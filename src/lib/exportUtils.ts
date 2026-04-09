import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

interface ExtractedData {
  type?: string;
  title?: string;
  headers?: string[];
  rows?: string[][];
  raw_text?: string;
  language?: string;
  confidence?: number;
}

export function downloadExcel(data: ExtractedData, fileName: string) {
  const headers = data.headers || ["Content"];
  const rows = data.rows || [];

  const wsData = [headers, ...rows];
  const ws = XLSX.utils.aoa_to_sheet(wsData);

  // Auto-size columns
  ws["!cols"] = headers.map((h, i) => {
    const maxLen = Math.max(
      h.length,
      ...rows.map((r) => (r[i] || "").length)
    );
    return { wch: Math.min(maxLen + 2, 40) };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, data.title?.slice(0, 31) || "Extracted");

  const baseName = fileName.replace(/\.[^.]+$/, "");
  XLSX.writeFile(wb, `${baseName}.xlsx`);
}

export function downloadPdf(data: ExtractedData, fileName: string) {
  const doc = new jsPDF();
  const title = data.title || fileName;
  const headers = data.headers || ["Content"];
  const rows = data.rows || [];

  // Title
  doc.setFontSize(16);
  doc.text(title, 14, 20);

  // Metadata
  doc.setFontSize(9);
  doc.setTextColor(120);
  const meta = [
    data.type && `Type: ${data.type}`,
    data.language && `Language: ${data.language.toUpperCase()}`,
    data.confidence != null && `Confidence: ${Math.round(data.confidence * 100)}%`,
  ]
    .filter(Boolean)
    .join("  •  ");
  if (meta) doc.text(meta, 14, 28);

  doc.setTextColor(0);

  // Table
  (doc as any).autoTable({
    head: [headers],
    body: rows,
    startY: 34,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    margin: { left: 14, right: 14 },
  });

  // Raw text on next page if present
  if (data.raw_text && data.raw_text.length > 0) {
    doc.addPage();
    doc.setFontSize(12);
    doc.text("Raw Extracted Text", 14, 20);
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(data.raw_text, 180);
    doc.text(lines, 14, 30);
  }

  const baseName = fileName.replace(/\.[^.]+$/, "");
  doc.save(`${baseName}.pdf`);
}
