import { motion } from "framer-motion";
import { FileSpreadsheet, FileText, Download, Share2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ResultsViewProps {
  fileName: string;
  onDownloadExcel: () => void;
  onDownloadPdf: () => void;
  onShare: () => void;
  onReset: () => void;
}

const ResultsView = ({ fileName, onDownloadExcel, onDownloadPdf, onShare, onReset }: ResultsViewProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-lg mx-auto"
    >
      {/* Success header */}
      <div className="text-center mb-8">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
          className="w-16 h-16 rounded-2xl bg-gradient-primary flex items-center justify-center mx-auto mb-4 shadow-elevated"
        >
          <svg className="w-8 h-8 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </motion.div>
        <h2 className="text-xl font-bold text-foreground">Conversion complete!</h2>
        <p className="text-sm text-muted-foreground mt-1">{fileName}</p>
      </div>

      {/* Preview card */}
      <div className="rounded-2xl bg-card shadow-card border border-border overflow-hidden mb-6">
        <div className="p-4 border-b border-border">
          <p className="text-sm font-semibold text-foreground">Extracted Data Preview</p>
        </div>
        <div className="p-4 space-y-2">
          {/* Mock table preview */}
          <div className="rounded-lg bg-surface-sunken p-3 font-mono text-xs text-muted-foreground space-y-1.5">
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold text-foreground">Column A</span>
              <span className="font-semibold text-foreground">Column B</span>
              <span className="font-semibold text-foreground">Column C</span>
            </div>
            <div className="h-px bg-border" />
            <div className="grid grid-cols-3 gap-2">
              <span>Data 1</span><span>Data 2</span><span>Data 3</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span>Data 4</span><span>Data 5</span><span>Data 6</span>
            </div>
            <div className="grid grid-cols-3 gap-2 opacity-50">
              <span>…</span><span>…</span><span>…</span>
            </div>
          </div>
        </div>
      </div>

      {/* Download buttons */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Button variant="hero" size="lg" onClick={onDownloadExcel} className="gap-2">
          <FileSpreadsheet className="w-5 h-5" />
          Excel
        </Button>
        <Button variant="outline" size="lg" onClick={onDownloadPdf} className="gap-2">
          <FileText className="w-5 h-5" />
          PDF
        </Button>
      </div>

      {/* Secondary actions */}
      <div className="flex gap-3">
        <Button variant="ghost" size="default" onClick={onShare} className="flex-1 gap-2">
          <Share2 className="w-4 h-4" />
          Share
        </Button>
        <Button variant="ghost" size="default" onClick={onReset} className="flex-1 gap-2">
          <RotateCcw className="w-4 h-4" />
          Scan another
        </Button>
      </div>
    </motion.div>
  );
};

export default ResultsView;
