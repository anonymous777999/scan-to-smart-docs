import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FileSpreadsheet,
  FileText,
  Share2,
  RotateCcw,
  Plus,
  Trash2,
  Copy,
  Check,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import ModelRouterBadge from "@/components/ModelRouterBadge";
import type { RoutingMeta } from "@/lib/modelRouting";

interface ExtractedData {
  type?: string;
  title?: string;
  headers?: string[];
  rows?: string[][];
  raw_text?: string;
  language?: string;
  confidence?: number;
  _routing?: RoutingMeta;
}

interface ResultsViewProps {
  fileName: string;
  extractedData?: ExtractedData | null;
  onDownloadExcel: (data: ExtractedData) => void;
  onDownloadPdf: (data: ExtractedData) => void;
  onShare: () => void;
  onReset: () => void;
}

const ResultsView = ({
  fileName,
  extractedData,
  onDownloadExcel,
  onDownloadPdf,
  onShare,
  onReset,
}: ResultsViewProps) => {
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [copied, setCopied] = useState<"csv" | "md" | null>(null);

  useEffect(() => {
    setHeaders(extractedData?.headers?.length ? extractedData.headers : ["Column A"]);
    setRows(
      extractedData?.rows?.length
        ? extractedData.rows.map((r) => [...r])
        : [[""]]
    );
  }, [extractedData]);

  const colCount = headers.length;

  const updateCell = (r: number, c: number, value: string) => {
    setRows((prev) => {
      const next = prev.map((row) => [...row]);
      while (next[r].length < colCount) next[r].push("");
      next[r][c] = value;
      return next;
    });
  };

  const updateHeader = (c: number, value: string) => {
    setHeaders((prev) => {
      const next = [...prev];
      next[c] = value;
      return next;
    });
  };

  const addRow = () => setRows((prev) => [...prev, Array(colCount).fill("")]);
  const deleteRow = (r: number) =>
    setRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== r) : prev));
  const addCol = () => {
    setHeaders((prev) => [...prev, `Column ${String.fromCharCode(65 + prev.length)}`]);
    setRows((prev) => prev.map((row) => [...row, ""]));
  };
  const deleteCol = (c: number) => {
    if (colCount <= 1) return;
    setHeaders((prev) => prev.filter((_, i) => i !== c));
    setRows((prev) => prev.map((row) => row.filter((_, i) => i !== c)));
  };

  const buildData = (): ExtractedData => ({
    ...extractedData,
    headers,
    rows,
  });

  const copyAs = async (format: "csv" | "md") => {
    const escapeCsv = (s: string) =>
      /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    let text = "";
    if (format === "csv") {
      text = [headers.map(escapeCsv).join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join("\n");
    } else {
      const sep = `| ${headers.map(() => "---").join(" | ")} |`;
      text = [
        `| ${headers.join(" | ")} |`,
        sep,
        ...rows.map((r) => `| ${r.join(" | ")} |`),
      ].join("\n");
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(format);
      toast.success(`Copied as ${format.toUpperCase()}`);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-2xl mx-auto"
    >
      {/* Success header */}
      <div className="text-center mb-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
          className="w-16 h-16 rounded-2xl bg-gradient-primary flex items-center justify-center mx-auto mb-4 shadow-elevated"
        >
          <svg
            className="w-8 h-8 text-primary-foreground"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </motion.div>
        <h2 className="text-xl font-bold text-foreground">Conversion complete!</h2>
        <p className="text-sm text-muted-foreground mt-1">{extractedData?.title || fileName}</p>
        <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
          {extractedData?.confidence != null && (() => {
            const pct = Math.round((extractedData.confidence ?? 0) * 100);
            const tier = pct >= 85 ? "high" : pct >= 65 ? "medium" : "low";
            const styles = {
              high: "bg-primary/10 text-primary border-primary/20",
              medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
              low: "bg-destructive/10 text-destructive border-destructive/20",
            }[tier];
            const label = { high: "High", medium: "Medium", low: "Low" }[tier];
            return (
              <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-semibold border", styles)}>
                {label} confidence · {pct}%
              </span>
            );
          })()}
          {extractedData?.language && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground">
              {extractedData.language.toUpperCase()}
            </span>
          )}
          {(extractedData as any)?._reused && (
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-accent text-accent-foreground" title="We reused a previous extraction of the same image">
              ♻︎ Reused
            </span>
          )}
        </div>
        {extractedData?.confidence != null && extractedData.confidence < 0.65 && (
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
            Some cells may be uncertain — please review and edit before exporting.
          </p>
        )}
      </div>

      {/* Smart router badge */}
      {extractedData?._routing && <ModelRouterBadge routing={extractedData._routing} />}

      {/* Editable table card */}
      <div className="rounded-2xl bg-card shadow-card border border-border overflow-hidden mb-4">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Pencil className="w-3.5 h-3.5 text-primary" />
            Edit before exporting
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm" onClick={() => copyAs("csv")} className="h-7 px-2 gap-1 text-xs">
              {copied === "csv" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              CSV
            </Button>
            <Button variant="ghost" size="sm" onClick={() => copyAs("md")} className="h-7 px-2 gap-1 text-xs">
              {copied === "md" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              MD
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface-sunken">
              <tr>
                <th className="w-8 px-2 py-2"></th>
                {headers.map((h, c) => (
                  <th key={c} className="px-2 py-2 text-left group relative">
                    <input
                      value={h}
                      onChange={(e) => updateHeader(c, e.target.value)}
                      className="w-full bg-transparent font-semibold text-foreground text-xs uppercase tracking-wide outline-none focus:bg-accent rounded px-1.5 py-1"
                    />
                    {colCount > 1 && (
                      <button
                        onClick={() => deleteCol(c)}
                        className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 rounded p-0.5 transition-opacity"
                        title="Delete column"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </th>
                ))}
                <th className="w-8 px-2">
                  <button
                    onClick={addCol}
                    className="text-muted-foreground hover:text-primary transition-colors"
                    title="Add column"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r} className="group border-t border-border hover:bg-accent/30">
                  <td className="px-2 py-1 text-center">
                    <button
                      onClick={() => deleteRow(r)}
                      className="opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 rounded p-0.5 transition-opacity"
                      title="Delete row"
                      disabled={rows.length <= 1}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                  {Array.from({ length: colCount }).map((_, c) => (
                    <td key={c} className="px-1 py-1 align-top">
                      <input
                        value={row[c] ?? ""}
                        onChange={(e) => updateCell(r, c, e.target.value)}
                        className={cn(
                          "w-full bg-transparent text-foreground outline-none rounded px-1.5 py-1 text-xs",
                          "focus:bg-background focus:ring-1 focus:ring-primary"
                        )}
                      />
                    </td>
                  ))}
                  <td></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-3 py-2 border-t border-border bg-surface-sunken">
          <Button variant="ghost" size="sm" onClick={addRow} className="h-7 gap-1 text-xs">
            <Plus className="w-3 h-3" />
            Add row
          </Button>
          <span className="text-xs text-muted-foreground ml-3">
            {rows.length} row{rows.length !== 1 ? "s" : ""} • {colCount} col{colCount !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Download buttons */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Button variant="hero" size="lg" onClick={() => onDownloadExcel(buildData())} className="gap-2">
          <FileSpreadsheet className="w-5 h-5" />
          Excel
        </Button>
        <Button variant="outline" size="lg" onClick={() => onDownloadPdf(buildData())} className="gap-2">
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
