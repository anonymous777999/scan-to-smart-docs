import { useState, useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import AppHeader from "@/components/AppHeader";
import UploadZone from "@/components/UploadZone";
import ProcessingView from "@/components/ProcessingView";
import ResultsView from "@/components/ResultsView";
import { toast } from "sonner";

type AppState = "idle" | "processing" | "done";
type ProcessingStage = "analyzing" | "extracting" | "formatting";

const Index = () => {
  const [state, setState] = useState<AppState>("idle");
  const [fileName, setFileName] = useState("");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<ProcessingStage>("analyzing");

  const simulateProcessing = useCallback(() => {
    setState("processing");
    setProgress(0);
    setStage("analyzing");

    const steps = [
      { stage: "analyzing" as const, target: 35, delay: 800 },
      { stage: "extracting" as const, target: 75, delay: 1200 },
      { stage: "formatting" as const, target: 100, delay: 1000 },
    ];

    let totalDelay = 0;
    steps.forEach(({ stage: s, target, delay }) => {
      totalDelay += delay;
      setTimeout(() => {
        setStage(s);
        setProgress(target);
      }, totalDelay);
    });

    setTimeout(() => {
      setState("done");
      toast.success("Document converted successfully!");
    }, totalDelay + 600);
  }, []);

  const handleFilesSelected = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      setFileName(files[0].name);
      simulateProcessing();
    },
    [simulateProcessing]
  );

  const handleReset = useCallback(() => {
    setState("idle");
    setProgress(0);
    setFileName("");
  }, []);

  const handleDownload = useCallback((type: string) => {
    toast.info(`${type} download will be available once backend is connected.`);
  }, []);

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
              {/* Hero text */}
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

              {/* Trust badges */}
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
