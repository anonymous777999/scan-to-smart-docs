import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import AppHeader from "@/components/AppHeader";
import UploadZone from "@/components/UploadZone";
import ProcessingView from "@/components/ProcessingView";
import ResultsView from "@/components/ResultsView";
import OnboardingTour from "@/components/OnboardingTour";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { downloadExcel, downloadPdf } from "@/lib/exportUtils";
import { prepareFile } from "@/lib/filePrep";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { CheckCircle2, Loader2, AlertCircle, RefreshCw } from "lucide-react";

const PROCESSING_TIMEOUT_MS = 75_000; // 75s — Anthropic vision typically returns under 30s

type AppState = "idle" | "processing" | "done";
type ProcessingStage = "analyzing" | "extracting" | "formatting";

interface QueueItem {
  file: File;
  status: "pending" | "processing" | "done" | "error";
  error?: string;
}

const Index = () => {
  const [state, setState] = useState<AppState>("idle");
  const [fileName, setFileName] = useState("");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<ProcessingStage>("analyzing");
  const [extractedData, setExtractedData] = useState<any>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [errorState, setErrorState] = useState<{ message: string; files: File[]; language: string; docType: string; forceModel: string } | null>(null);
  const { user } = useAuth();

  const processFile = useCallback(
    async (rawFile: File, language: string, docType: string, forceModel: string) => {
      if (!user) throw new Error("Not signed in");

      // 1) Client-side preprocessing: HEIC→JPEG, resize, validate, hash
      setProgress(8);
      setStage("analyzing");
      const { file, hash } = await prepareFile(rawFile);

      const filePath = `${user.id}/${Date.now()}_${file.name}`;
      setProgress(20);

      const { error: uploadError } = await supabase.storage
        .from("uploads")
        .upload(filePath, file);
      if (uploadError) throw new Error("Upload failed: " + uploadError.message);

      setProgress(35);
      setStage("extracting");

      const { data: conversion, error: convError } = await supabase
        .from("conversions")
        .insert({
          user_id: user.id,
          file_name: file.name,
          file_path: filePath,
          status: "pending",
        })
        .select()
        .single();
      if (convError) throw new Error("Failed to create conversion record");

      setProgress(50);

      const fnBody: any = {
        conversionId: conversion.id,
        filePath,
        language,
        docType,
        fileHash: hash,
        fileSize: file.size,
      };
      if (forceModel && forceModel !== "auto") fnBody.forceModel = forceModel;

      // Race the invocation against a client-side timeout so users never get stuck.
      const invokePromise = supabase.functions.invoke("extract-document", { body: fnBody });
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Extraction is taking longer than expected. Please retry.")),
          PROCESSING_TIMEOUT_MS
        )
      );

      const { data: result, error: fnError } = (await Promise.race([
        invokePromise,
        timeoutPromise,
      ])) as Awaited<typeof invokePromise>;
      if (fnError) throw new Error(fnError.message || "Extraction failed");

      setProgress(85);
      setStage("formatting");
      await new Promise((r) => setTimeout(r, 300));
      setProgress(100);
      return result.data;
    },
    [user]
  );

  const handleFilesSelected = useCallback(
    async (files: File[], language: string = "auto", docType: string = "auto", forceModel: string = "auto") => {
      if (files.length === 0 || !user) return;
      setErrorState(null);

      // Single file
      if (files.length === 1) {
        const file = files[0];
        setFileName(file.name);
        setQueue([]);
        setState("processing");
        setProgress(0);
        try {
          const data = await processFile(file, language, docType, forceModel);
          setExtractedData(data);
          setState("done");
          toast.success("Document converted!");
        } catch (e: any) {
          console.error(e);
          setErrorState({ message: e.message || "Processing failed", files, language, docType, forceModel });
          setState("idle");
        }
        return;
      }

      // Batch
      const items: QueueItem[] = files.map((f) => ({ file: f, status: "pending" }));
      setQueue(items);
      setState("processing");
      setFileName(`Batch (${files.length} files)`);

      const lastResults: any[] = [];
      for (let i = 0; i < files.length; i++) {
        setQueue((prev) => prev.map((q, idx) => (idx === i ? { ...q, status: "processing" } : q)));
        setProgress(0);
        try {
          const data = await processFile(files[i], language, docType, forceModel);
          lastResults.push(data);
          setQueue((prev) => prev.map((q, idx) => (idx === i ? { ...q, status: "done" } : q)));
        } catch (e: any) {
          setQueue((prev) =>
            prev.map((q, idx) => (idx === i ? { ...q, status: "error", error: e.message } : q))
          );
        }
      }

      if (lastResults.length > 0) {
        setExtractedData(lastResults[lastResults.length - 1]);
        setFileName(files[files.length - 1].name);
        setState("done");
        toast.success(`Processed ${lastResults.length} of ${files.length} file(s)`);
      } else {
        toast.error("All files failed to process");
        setState("idle");
      }
    },
    [user, processFile]
  );

  const handleTrySample = useCallback(async () => {
    try {
      const res = await fetch("/samples/sample-receipt.jpg");
      const blob = await res.blob();
      const file = new File([blob], "sample-receipt.jpg", { type: "image/jpeg" });
      handleFilesSelected([file], "en", "receipt", "auto");
    } catch {
      toast.error("Failed to load sample");
    }
  }, [handleFilesSelected]);

  const handleReset = useCallback(() => {
    setState("idle");
    setProgress(0);
    setFileName("");
    setExtractedData(null);
    setQueue([]);
    setErrorState(null);
  }, []);

  const handleRetry = useCallback(
    (newLanguage?: string) => {
      if (!errorState) return;
      handleFilesSelected(
        errorState.files,
        newLanguage ?? errorState.language,
        errorState.docType,
        errorState.forceModel
      );
    },
    [errorState, handleFilesSelected]
  );

  const handleDownloadExcel = useCallback(
    (data: any) => {
      try {
        downloadExcel(data, fileName);
        toast.success("Excel file downloaded!");
      } catch {
        toast.error("Failed to generate Excel file");
      }
    },
    [fileName]
  );

  const handleDownloadPdf = useCallback(
    (data: any) => {
      try {
        downloadPdf(data, fileName);
        toast.success("PDF file downloaded!");
      } catch {
        toast.error("Failed to generate PDF file");
      }
    },
    [fileName]
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <OnboardingTour />
      <AppHeader />

      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-8">
        <AnimatePresence mode="wait">
          {state === "idle" && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full"
            >
              <div className="text-center mb-8 max-w-md mx-auto">
                <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight leading-tight">
                  Images to <span className="text-gradient-primary">Excel & PDF</span>
                  <br />
                  in seconds
                </h1>
                <p className="text-muted-foreground mt-3 text-base">
                  Upload any document, invoice, or handwritten note.
                  <br className="hidden sm:block" /> AI extracts and structures it for you.
                </p>
              </div>

              {errorState && (
                <div className="max-w-lg mx-auto mb-4 rounded-2xl bg-destructive/10 border border-destructive/30 p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground">Extraction failed</p>
                      <p className="text-xs text-muted-foreground mt-0.5 break-words">
                        {errorState.message}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        <Button size="sm" variant="default" onClick={() => handleRetry()}>
                          <RefreshCw className="w-3 h-3 mr-1.5" />
                          Retry
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleRetry("en")}>
                          Try in English
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setErrorState(null)}>
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <UploadZone onFilesSelected={handleFilesSelected} onTrySample={handleTrySample} />

              <div className="flex items-center justify-center gap-6 mt-10 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  10+ languages
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  Tables & forms
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  Handwriting
                </span>
              </div>
            </motion.div>
          )}

          {state === "processing" && (
            <motion.div
              key="processing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full"
            >
              <ProcessingView fileName={fileName} progress={progress} stage={stage} />
              {queue.length > 0 && (
                <div className="w-full max-w-lg mx-auto mt-6 rounded-2xl bg-card border border-border shadow-card p-4">
                  <p className="text-sm font-semibold text-foreground mb-3">Batch progress</p>
                  <ul className="space-y-2">
                    {queue.map((q, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-3 text-sm text-muted-foreground"
                      >
                        {q.status === "done" && (
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        )}
                        {q.status === "processing" && (
                          <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />
                        )}
                        {q.status === "pending" && (
                          <span className="w-4 h-4 rounded-full border-2 border-border shrink-0" />
                        )}
                        {q.status === "error" && (
                          <AlertCircle className="w-4 h-4 text-destructive shrink-0" />
                        )}
                        <span className="truncate flex-1">{q.file.name}</span>
                        <span className="text-xs capitalize">{q.status}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          )}

          {state === "done" && (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full"
            >
              <ResultsView
                fileName={fileName}
                extractedData={extractedData}
                onDownloadExcel={handleDownloadExcel}
                onDownloadPdf={handleDownloadPdf}
                onShare={() => toast.info("Share feature coming soon!")}
                onReset={handleReset}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default Index;
