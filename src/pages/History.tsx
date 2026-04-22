import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, FileText, Search, Download, Calendar, AlertCircle, Loader2, CheckCircle2, Trash2 } from "lucide-react";
import AppHeader from "@/components/AppHeader";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { downloadExcel, downloadPdf } from "@/lib/exportUtils";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

interface Conversion {
  id: string;
  file_name: string;
  status: string;
  created_at: string;
  extracted_data: any;
  error_message: string | null;
}

const statusConfig: Record<string, { icon: any; className: string; label: string }> = {
  completed: { icon: CheckCircle2, className: "text-primary", label: "Completed" },
  pending: { icon: Loader2, className: "text-muted-foreground animate-spin", label: "Pending" },
  processing: { icon: Loader2, className: "text-primary animate-spin", label: "Processing" },
  failed: { icon: AlertCircle, className: "text-destructive", label: "Failed" },
};

const History = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<Conversion[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "completed" | "failed">("all");

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("conversions")
        .select("id, file_name, status, created_at, extracted_data, error_message")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) toast.error("Failed to load history");
      else setItems(data || []);
      setLoading(false);
    })();
  }, [user]);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (filter !== "all" && it.status !== filter) return false;
      if (query && !it.file_name.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [items, query, filter]);

  const handleDownload = (item: Conversion, type: "excel" | "pdf") => {
    if (!item.extracted_data) {
      toast.error("No extracted data available");
      return;
    }
    try {
      if (type === "excel") downloadExcel(item.extracted_data, item.file_name);
      else downloadPdf(item.extracted_data, item.file_name);
      toast.success(`${type.toUpperCase()} downloaded`);
    } catch {
      toast.error("Download failed");
    }
  };

  const handleDelete = async (item: Conversion) => {
    if (!confirm(`Delete "${item.file_name}"? This can't be undone.`)) return;
    const prev = items;
    setItems((curr) => curr.filter((i) => i.id !== item.id));
    const { error } = await supabase.from("conversions").delete().eq("id", item.id);
    if (error) {
      setItems(prev);
      toast.error("Failed to delete");
    } else {
      toast.success("Deleted");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AppHeader />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 pb-12">
        <div className="flex items-center gap-2 mb-6">
          <Link to="/app">
            <Button variant="ghost" size="icon" aria-label="Back">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight">History</h1>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search files…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            {(["all", "completed", "failed"] as const).map((f) => (
              <Button
                key={f}
                variant={filter === f ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter(f)}
                className="capitalize"
              >
                {f}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-2xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">
              {items.length === 0 ? "No conversions yet" : "No matches"}
            </p>
            {items.length === 0 && (
              <Link to="/app">
                <Button className="mt-4">Convert your first document</Button>
              </Link>
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {filtered.map((item, i) => {
              const cfg = statusConfig[item.status] || statusConfig.pending;
              const StatusIcon = cfg.icon;
              return (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="rounded-2xl bg-card border border-border shadow-soft p-4 flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-accent-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate">{item.file_name}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                      <span className={`flex items-center gap-1 ${cfg.className}`}>
                        <StatusIcon className="w-3 h-3" />
                        {cfg.label}
                      </span>
                    </div>
                  </div>
                  {item.status === "completed" && item.extracted_data && (
                    <div className="flex gap-1 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownload(item, "excel")}
                        aria-label="Download Excel"
                      >
                        <Download className="w-3 h-3 mr-1" />
                        Excel
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDownload(item, "pdf")}
                        aria-label="Download PDF"
                      >
                        PDF
                      </Button>
                    </div>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => handleDelete(item)}
                    aria-label="Delete"
                    className="shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </motion.li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
};

export default History;
