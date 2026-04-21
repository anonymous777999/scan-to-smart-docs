import { motion } from "framer-motion";
import { Cpu, Gauge, PiggyBank } from "lucide-react";
import { clarityLabel, modelDisplay, type RoutingMeta } from "@/lib/modelRouting";
import { Badge } from "@/components/ui/badge";

interface Props {
  routing: RoutingMeta;
}

const ModelRouterBadge = ({ routing }: Props) => {
  const m = modelDisplay(routing.modelUsed);
  const score = routing.clarityScore;
  const scorePct = Math.min(100, Math.max(0, ((11 - score) / 10) * 100)); // higher = clearer

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border bg-card shadow-soft p-4 mb-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Badge variant="default" className="gap-1 text-xs">
            <span>{m.emoji}</span>
            {m.name}
          </Badge>
          {routing.forced ? (
            <span className="text-xs text-muted-foreground">Forced by user</span>
          ) : (
            <span className="text-xs text-muted-foreground">Auto-selected</span>
          )}
        </div>
        {routing.costSavedUsd > 0 && !routing.forced && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
            <PiggyBank className="w-3.5 h-3.5" />
            Saved ~${routing.costSavedUsd.toFixed(3)} vs Opus
          </div>
        )}
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Gauge className="w-3.5 h-3.5" />
            Image Clarity
          </span>
          <span className="font-semibold text-foreground">
            {clarityLabel(score)} · {score}/10
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${scorePct}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="h-full bg-gradient-primary rounded-full"
          />
        </div>
        {routing.scoreReason && (
          <p className="text-xs text-muted-foreground mt-2 italic">
            <Cpu className="inline w-3 h-3 mr-1" />
            {routing.scoreReason}
          </p>
        )}
      </div>
    </motion.div>
  );
};

export default ModelRouterBadge;
