import { motion } from "framer-motion";
import { FileSpreadsheet, FileText, Share2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ResultsViewProps {
  fileName: string;
  extractedData?: {
    type?: string;
    title?: string;
    headers?: string[];
    rows?: string[][];
    raw_text?: string;
    language?: string;
    confidence?: number;
  } | null;
  onDownloadExcel: () => void;
  onDownloadPdf: () => void;
  onShare: () => void;
  onReset: () => void;
}

const ResultsView = ({ fileName, extractedData, onDownloadExcel, onDownloadPdf, onShare, onReset }: ResultsViewProps) => {
  const headers = extractedData?.headers || ["Column A", "Column B", "Column C"];
  const rows = extractedData?.rows || [["Data 1", "Data 2", "Data 3"]];
  const displayRows = rows.slice(0, 5);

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
        <p className="text-sm text-muted-foreground mt-1">{extractedData?.title || fileName}</p>
        {extractedData?.confidence != null && (
          <p className="text-xs text-muted-foreground mt-1">
            Confidence: {Math.round(extractedData.confidence * 100)}% • {extractedData.language?.toUpperCase()} • {extractedData.type}
          </p>
        )}
      </div>

      {/* Preview card */}
      <div className="rounded-2xl bg-card shadow-card border border-border overflow-hidden mb-6">
        <div className="p-4 border-b border-border">
          <p className="text-sm font-semibold text-foreground">Extracted Data Preview</p>
        </div>
        <div className="p-4">
          <div className="rounded-lg bg-surface-sunken p-3 font-mono text-xs text-muted-foreground space-y-1.5 overflow-x-auto">
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(headers.length, 5)}, minmax(0, 1fr))` }}>
              {headers.slice(0, 5).map((h, i) => (
                <span key={i} className="font-semibold text-foreground truncate">{h}</span>
              ))}
            </div>
            <div className="h-px bg-border" />
            {displayRows.map((row, ri) => (
              <div key={ri} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(headers.length, 5)}, minmax(0, 1fr))` }}>
                {row.slice(0, 5).map((cell, ci) => (
                  <span key={ci} className="truncate">{cell}</span>
                ))}
              </div>
            ))}
            {rows.length > 5 && (
              <div className="text-center opacity-50">+{rows.length - 5} more rows</div>
            )}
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
