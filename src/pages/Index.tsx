import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import AppHeader from "@/components/AppHeader";
import UploadZone from "@/components/UploadZone";
import ProcessingView from "@/components/ProcessingView";
import ResultsView from "@/components/ResultsView";
import { toast } from "sonner";
import { downloadExcel, downloadPdf } from "@/lib/exportUtils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type AppState = "idle" | "processing" | "done";
type ProcessingStage = "analyzing" | "extracting" | "formatting";

const Index = () => {
  const [state, setState] = useState<AppState>("idle");
  const [fileName, setFileName] = useState("");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<ProcessingStage>("analyzing");
  const [extractedData, setExtractedData] = useState<any>(null);
  const { user } = useAuth();

  const handleFilesSelected = useCallback(
    async (files: File[], language: string = "auto") => {
      if (files.length === 0 || !user) return;

      const file = files[0];
      setFileName(file.name);
      setState("processing");
      setProgress(0);
      setStage("analyzing");

      try {
        // Upload to storage
        const filePath = `${user.id}/${Date.now()}_${file.name}`;
        setProgress(15);

        const { error: uploadError } = await supabase.storage
          .from("uploads")
          .upload(filePath, file);

        if (uploadError) throw new Error("Upload failed: " + uploadError.message);

        setProgress(30);
        setStage("extracting");

        // Create conversion record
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

        setProgress(45);

        // Call AI extraction
        const { data: result, error: fnError } = await supabase.functions.invoke(
          "extract-document",
          {
            body: { conversionId: conversion.id, filePath, language },
          }
        );

        if (fnError) throw new Error(fnError.message || "Extraction failed");

        setProgress(85);
        setStage("formatting");

        // Brief delay for animation
        await new Promise((r) => setTimeout(r, 500));
        setProgress(100);

        setExtractedData(result.data);
        setState("done");
        toast.success("Document converted successfully!");
      } catch (error: any) {
        console.error("Processing error:", error);
        toast.error(error.message || "Processing failed. Please try again.");
        setState("idle");
      }
    },
    [user]
  );

  const handleReset = useCallback(() => {
    setState("idle");
    setProgress(0);
    setFileName("");
    setExtractedData(null);
  }, []);

  const handleDownloadExcel = useCallback(() => {
    if (!extractedData) return;
    try {
      downloadExcel(extractedData, fileName);
      toast.success("Excel file downloaded!");
    } catch {
      toast.error("Failed to generate Excel file");
    }
  }, [extractedData, fileName]);

  const handleDownloadPdf = useCallback(() => {
    if (!extractedData) return;
    try {
      downloadPdf(extractedData, fileName);
      toast.success("PDF file downloaded!");
    } catch {
      toast.error("Failed to generate PDF file");
    }
  }, [extractedData, fileName]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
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
                  Images to{" "}
                  <span className="text-gradient-primary">Excel & PDF</span>
                  <br />in seconds
                </h1>
                <p className="text-muted-foreground mt-3 text-base">
                  Upload any document, invoice, or handwritten note.
                  <br className="hidden sm:block" /> AI extracts and structures it for you.
                </p>
              </div>

              <UploadZone onFilesSelected={handleFilesSelected} />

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
                onDownloadExcel={() => handleDownload("Excel")}
                onDownloadPdf={() => handleDownload("PDF")}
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
