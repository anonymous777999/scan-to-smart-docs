import { motion } from "framer-motion";
import { FileText, Table, Sparkles } from "lucide-react";

interface ProcessingViewProps {
  fileName: string;
  progress: number;
  stage: "analyzing" | "extracting" | "formatting";
}

const stages = {
  analyzing: { label: "Analyzing image…", icon: Sparkles, detail: "Detecting content type & language" },
  extracting: { label: "Extracting data…", icon: Table, detail: "Reading tables, text & structure" },
  formatting: { label: "Formatting output…", icon: FileText, detail: "Building your document" },
};

const ProcessingView = ({ fileName, progress, stage }: ProcessingViewProps) => {
  const current = stages[stage];
  const Icon = current.icon;

  return (
    <div className="w-full max-w-md mx-auto text-center">
      {/* Animated scanner */}
      <div className="relative w-48 h-64 mx-auto mb-8 rounded-2xl bg-card shadow-card overflow-hidden">
        <div className="absolute inset-4 rounded-lg bg-surface-sunken flex items-center justify-center">
          <p className="text-xs text-muted-foreground font-mono truncate px-2">{fileName}</p>
        </div>
        <motion.div
          className="absolute left-0 right-0 h-0.5 bg-gradient-primary"
          animate={{ top: ["0%", "100%", "0%"] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="absolute inset-0 rounded-2xl ring-1 ring-primary/20" />
      </div>

      {/* Status */}
      <motion.div
        key={stage}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center gap-2"
      >
        <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
          <Icon className="w-5 h-5 text-accent-foreground" />
        </div>
        <p className="text-lg font-semibold text-foreground">{current.label}</p>
        <p className="text-sm text-muted-foreground">{current.detail}</p>
      </motion.div>

      {/* Progress bar */}
      <div className="mt-6 w-full h-2 rounded-full bg-secondary overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-primary"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>
      <p className="text-xs text-muted-foreground mt-2 font-mono">{progress}%</p>
    </div>
  );
};

export default ProcessingView;
