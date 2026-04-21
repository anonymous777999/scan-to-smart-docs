import { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, Camera, Image as ImageIcon, FileStack, Globe, Sparkles, Cpu } from "lucide-react";
import { MODEL_OPTIONS } from "@/lib/modelRouting";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const SUPPORTED_LANGUAGES = [
  { code: "auto", label: "Auto-detect" },
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "mr", label: "मराठी (Marathi)" },
  { code: "ta", label: "தமிழ் (Tamil)" },
  { code: "te", label: "తెలుగు (Telugu)" },
  { code: "bn", label: "বাংলা (Bengali)" },
  { code: "gu", label: "ગુજરાતી (Gujarati)" },
  { code: "kn", label: "ಕನ್ನಡ (Kannada)" },
  { code: "ml", label: "മലയാളം (Malayalam)" },
  { code: "pa", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "ur", label: "اردو (Urdu)" },
  { code: "es", label: "Español (Spanish)" },
  { code: "fr", label: "Français (French)" },
  { code: "de", label: "Deutsch (German)" },
  { code: "ar", label: "العربية (Arabic)" },
] as const;

export const DOC_TYPES = [
  { id: "auto", label: "Auto", emoji: "✨" },
  { id: "invoice", label: "Invoice", emoji: "🧾" },
  { id: "receipt", label: "Receipt", emoji: "🧮" },
  { id: "handwritten", label: "Notes", emoji: "✍️" },
  { id: "table", label: "Table", emoji: "📊" },
  { id: "id_card", label: "ID Card", emoji: "🪪" },
  { id: "business_card", label: "Card", emoji: "💼" },
] as const;

interface UploadZoneProps {
  onFilesSelected: (files: File[], language: string, docType: string, forceModel: string) => void;
  onTrySample?: () => void;
}

const UploadZone = ({ onFilesSelected, onTrySample }: UploadZoneProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [language, setLanguage] = useState("auto");
  const [docType, setDocType] = useState<string>("auto");
  const [forceModel, setForceModel] = useState<string>("auto");

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const batchRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith("image/")
      );
      if (files.length > 0) onFilesSelected(files, language, docType, forceModel);
    },
    [onFilesSelected, language, docType, forceModel]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) onFilesSelected(files, language, docType, forceModel);
      e.target.value = "";
    },
    [onFilesSelected, language, docType, forceModel]
  );

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* Document type chips */}
      <div className="mb-4 -mx-4 px-4 overflow-x-auto scrollbar-none">
        <div className="flex gap-2 min-w-min justify-center">
          {DOC_TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setDocType(t.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-200 active:scale-95 border",
                docType === t.id
                  ? "bg-primary text-primary-foreground border-primary shadow-soft"
                  : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
              )}
            >
              <span>{t.emoji}</span>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <motion.div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        animate={isDragging ? { scale: 1.02 } : { scale: 1 }}
        className={`relative rounded-2xl border-2 border-dashed p-10 text-center transition-colors duration-200 cursor-pointer ${
          isDragging
            ? "border-primary bg-accent"
            : "border-border hover:border-primary/50 hover:bg-accent/50"
        }`}
      >
        <input
          ref={galleryRef}
          type="file"
          accept="image/*"
          onChange={handleFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={isDragging ? "dragging" : "idle"}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex flex-col items-center gap-4 pointer-events-none"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-elevated">
              <Upload className="w-7 h-7 text-primary-foreground" />
            </div>

            <div>
              <p className="text-lg font-semibold text-foreground">
                {isDragging ? "Drop images here" : "Upload your images"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Drag & drop or tap to browse • PNG, JPG, HEIC
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Language + Model selectors */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-muted-foreground" />
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="w-44 h-9 text-sm">
              <SelectValue placeholder="Select language" />
            </SelectTrigger>
            <SelectContent>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <SelectItem key={lang.code} value={lang.code}>
                  {lang.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-muted-foreground" />
          <Select value={forceModel} onValueChange={setForceModel}>
            <SelectTrigger className="w-52 h-9 text-sm" title="Force a specific model (power users)">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MODEL_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  <span className="mr-1.5">{opt.emoji}</span>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Hidden inputs for quick actions */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileInput}
        className="hidden"
      />
      <input
        ref={batchRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileInput}
        className="hidden"
      />

      {/* Quick action buttons */}
      <div className="flex gap-3 mt-4 justify-center">
        <QuickAction icon={Camera} label="Camera" onClick={() => cameraRef.current?.click()} />
        <QuickAction icon={ImageIcon} label="Gallery" onClick={() => galleryRef.current?.click()} />
        <QuickAction icon={FileStack} label="Batch" onClick={() => batchRef.current?.click()} />
      </div>

      {onTrySample && (
        <div className="mt-5 flex justify-center">
          <Button variant="ghost" size="sm" onClick={onTrySample} className="gap-2 text-muted-foreground hover:text-primary">
            <Sparkles className="w-4 h-4" />
            Try a sample document
          </Button>
        </div>
      )}
    </div>
  );
};

const QuickAction = ({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Camera;
  label: string;
  onClick?: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="flex flex-col items-center gap-1.5 px-5 py-3 rounded-xl bg-card shadow-soft hover:shadow-card transition-all duration-200 active:scale-95"
  >
    <Icon className="w-5 h-5 text-primary" />
    <span className="text-xs font-medium text-muted-foreground">{label}</span>
  </button>
);

export default UploadZone;
