// Shared model routing constants & helpers (frontend)
export const MODEL_HAIKU = "claude-haiku-4-5-20251001";
export const MODEL_SONNET = "claude-sonnet-4-6";
export const MODEL_OPUS = "claude-opus-4-6";

export type RoutedModel = typeof MODEL_HAIKU | typeof MODEL_SONNET | typeof MODEL_OPUS;

export interface RoutingMeta {
  clarityScore: number;
  scoreReason?: string;
  modelUsed: RoutedModel | string;
  forced: boolean;
  scorerUsed: boolean;
  costSavedUsd: number;
  actualCostUsd: number;
  opusCostUsd: number;
}

export const MODEL_OPTIONS = [
  { value: "auto", label: "Auto (Best Balance)", emoji: "🤖", hint: "Picks the right model for each image" },
  { value: MODEL_HAIKU, label: "Fast — cheapest", emoji: "⚡", hint: "Best for clear screenshots" },
  { value: MODEL_SONNET, label: "Balanced — recommended", emoji: "🧠", hint: "Good speed + accuracy" },
  { value: MODEL_OPUS, label: "Best — most accurate", emoji: "🔥", hint: "Slow & costly, use for tough images" },
] as const;

export function modelDisplay(model: string): { emoji: string; name: string } {
  if (model === MODEL_HAIKU) return { emoji: "⚡", name: "Haiku" };
  if (model === MODEL_SONNET) return { emoji: "🧠", name: "Sonnet" };
  if (model === MODEL_OPUS) return { emoji: "🔥", name: "Opus" };
  return { emoji: "🤖", name: model };
}

export function clarityLabel(score: number): string {
  if (score <= 3) return "Crystal clear";
  if (score <= 5) return "Mostly clear";
  if (score <= 7) return "Moderate";
  return "Very vague";
}
