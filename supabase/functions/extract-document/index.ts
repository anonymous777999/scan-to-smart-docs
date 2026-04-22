import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.101.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Claude model IDs (per user spec)
const MODEL_HAIKU = "claude-haiku-4-5-20251001";
const MODEL_SONNET = "claude-sonnet-4-6";
const MODEL_OPUS = "claude-opus-4-6";

// Approx per-image cost (USD) — rough estimates for "cost saved" UI
const COST_PER_CALL: Record<string, number> = {
  [MODEL_HAIKU]: 0.004,
  [MODEL_SONNET]: 0.025,
  [MODEL_OPUS]: 0.12,
};

function selectModel(score: number): string {
  if (score <= 3) return MODEL_HAIKU;
  if (score <= 7) return MODEL_SONNET;
  return MODEL_OPUS;
}

async function callAnthropic(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userText: string,
  base64: string,
  mediaType: string,
  maxTokens: number,
) {
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
            { type: "text", text: userText },
          ],
        },
      ],
    }),
  });
  return resp;
}

function extractJson(text: string): any | null {
  // Try direct parse, else find first { ... } block
  try { return JSON.parse(text); } catch { /* fallthrough */ }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try { return JSON.parse(text.slice(start, end + 1)); } catch { return null; }
  }
  // Try array fallback
  const aStart = text.indexOf("[");
  const aEnd = text.lastIndexOf("]");
  if (aStart !== -1 && aEnd > aStart) {
    try { return JSON.parse(text.slice(aStart, aEnd + 1)); } catch { return null; }
  }
  return null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anthropicKey = Deno.env.get("ANTHROPIC_API_KEY");

    if (!anthropicKey) {
      return new Response(JSON.stringify({ error: "AI service not configured (missing ANTHROPIC_API_KEY)" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAuth = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { conversionId, filePath, language, docType, forceModel, fileHash, fileSize } = await req.json();
    if (!conversionId || !filePath) {
      return new Response(JSON.stringify({ error: "Missing conversionId or filePath" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const langHint = language && language !== "auto"
      ? ` The document is in ${language} language. Extract text in that language.`
      : "";
    const typeHints: Record<string, string> = {
      invoice: " This is an INVOICE — extract line items as rows with columns: Description, Qty, Unit Price, Amount. Include subtotal/tax/total as final rows.",
      receipt: " This is a RECEIPT — extract items with columns: Item, Qty, Price. Include totals.",
      handwritten: " This is HANDWRITTEN content — preserve original line breaks; if not tabular, use a single 'Content' column with one line per row.",
      table: " This is a TABLE/SPREADSHEET — preserve exact column order and headers from the image.",
      id_card: " This is an ID CARD — extract as field/value pairs with headers ['Field','Value'].",
      business_card: " This is a BUSINESS CARD — extract as field/value pairs with headers ['Field','Value'] (Name, Title, Company, Phone, Email, Address, Website).",
    };
    const typeHint = docType && typeHints[docType] ? typeHints[docType] : "";

    const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

    // ---------- Dedupe: reuse last successful extraction with the same hash for this user ----------
    if (fileHash) {
      const { data: prior } = await supabaseAdmin
        .from("conversions")
        .select("extracted_data")
        .eq("user_id", user.id)
        .eq("status", "completed")
        .filter("extracted_data->>_hash", "eq", fileHash)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (prior?.extracted_data) {
        const reused = { ...(prior.extracted_data as any), _reused: true };
        await supabaseAdmin.from("conversions").update({
          status: "completed",
          extracted_data: reused,
        }).eq("id", conversionId);
        return new Response(JSON.stringify({ success: true, data: reused, routing: reused._routing, reused: true }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    await supabaseAdmin.from("conversions").update({ status: "processing" }).eq("id", conversionId);

    // Download image
    const { data: fileData, error: downloadError } = await supabaseAdmin.storage
      .from("uploads")
      .download(filePath);
    if (downloadError || !fileData) {
      await supabaseAdmin.from("conversions").update({
        status: "failed",
        error_message: "Failed to download uploaded file",
      }).eq("id", conversionId);
      return new Response(JSON.stringify({ error: "Failed to download file" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Base64 encode (chunked)
    const arrayBuffer = await fileData.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize) as unknown as number[]);
    }
    const base64 = btoa(binary);
    const rawType = fileData.type || "image/jpeg";
    // Anthropic supports image/jpeg, image/png, image/gif, image/webp
    const mediaType = ["image/jpeg", "image/png", "image/gif", "image/webp"].includes(rawType)
      ? rawType
      : "image/jpeg";

    // ---------- STEP 1: Complexity Scorer (Haiku) ----------
    let clarityScore = 5;
    let scoreReason = "";
    let scorerUsed = true;

    const validForce = forceModel && [MODEL_HAIKU, MODEL_SONNET, MODEL_OPUS].includes(forceModel);

    // Skip scorer for obvious "easy" cases: clean small uploads of structured docs.
    // This saves ~800ms + a Haiku call when the user already told us it's a table/screenshot.
    const SKIP_SIZE_BYTES = 700 * 1024; // ~700KB
    const easyDocTypes = new Set(["table", "invoice", "receipt", "id_card", "business_card"]);
    const canSkipScorer =
      !validForce &&
      typeof fileSize === "number" &&
      fileSize > 0 &&
      fileSize <= SKIP_SIZE_BYTES &&
      easyDocTypes.has(docType);

    if (canSkipScorer) {
      clarityScore = 2;
      scoreReason = "Small structured upload — scored as clear without an extra call.";
      scorerUsed = false;
    } else if (!validForce) {
      try {
        const scoreResp = await callAnthropic(
          anthropicKey,
          MODEL_HAIKU,
          "You are an image-clarity scorer. Reply with ONLY a compact JSON object.",
          `Analyze the image clarity for OCR/table-extraction. Return ONLY: {"score": <1-10>, "reason": "<short>"}.
Score guide:
1-3 = clear, well-structured (clean table/spreadsheet screenshot)
4-7 = moderate vagueness (blurry, partial, low contrast)
8-10 = extreme vagueness (heavily distorted, unreadable, noisy scan)`,
          base64,
          mediaType,
          150,
        );
        if (scoreResp.ok) {
          const sData = await scoreResp.json();
          const txt = sData?.content?.[0]?.text ?? "";
          const parsed = extractJson(txt);
          if (parsed && typeof parsed.score === "number") {
            clarityScore = Math.max(1, Math.min(10, Math.round(parsed.score)));
            scoreReason = String(parsed.reason ?? "");
          }
        } else {
          console.warn("Scorer failed, defaulting to score=5", scoreResp.status);
          scorerUsed = false;
        }
      } catch (e) {
        console.warn("Scorer error", e);
        scorerUsed = false;
      }
    }

    // ---------- STEP 2: Router ----------
    const selectedModel = validForce ? forceModel : selectModel(clarityScore);

    // ---------- STEP 3: Extraction ----------
    const extractionSystem = `You are a document extraction AI. Analyze the image and extract ALL text, tables, forms, and structured data.${langHint}${typeHint} Return a JSON object with:
- "type": one of "table", "invoice", "form", "receipt", "handwritten", "document"
- "title": a short title describing the document
- "headers": array of column headers (for tables) or field names
- "rows": array of arrays with the data values
- "raw_text": the full extracted text
- "language": detected language code (e.g. "en", "hi", "mr")
- "confidence": number 0-1
Return ONLY valid JSON, no markdown, no commentary.`;

    const extractionUser = `Extract all tabular data from this image. Return as JSON with headers and rows arrays where headers are column names. Be thorough even if the image is unclear.`;

    const exResp = await callAnthropic(
      anthropicKey,
      selectedModel,
      extractionSystem,
      extractionUser,
      base64,
      mediaType,
      4096,
    );

    if (!exResp.ok) {
      const status = exResp.status;
      const bodyText = await exResp.text();
      console.error("Anthropic extraction failed", status, bodyText);
      let errorMsg = `Extraction failed (${status})`;
      if (status === 429) errorMsg = "Anthropic rate limit exceeded. Please try again later.";
      if (status === 401) errorMsg = "Invalid Anthropic API key.";
      if (status === 402 || status === 529) errorMsg = "Anthropic credits/capacity exhausted.";
      await supabaseAdmin.from("conversions").update({
        status: "failed",
        error_message: errorMsg,
      }).eq("id", conversionId);
      return new Response(JSON.stringify({ error: errorMsg }), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const exData = await exResp.json();
    const exText = exData?.content?.[0]?.text ?? "";
    let extractedData: any = extractJson(exText);

    // Normalize array-of-objects → headers/rows shape
    if (Array.isArray(extractedData)) {
      const arr = extractedData;
      const headerSet = new Set<string>();
      arr.forEach((o: any) => o && typeof o === "object" && Object.keys(o).forEach((k) => headerSet.add(k)));
      const headers = Array.from(headerSet);
      const rows = arr.map((o: any) => headers.map((h) => String(o?.[h] ?? "")));
      extractedData = {
        type: "table",
        title: "Extracted Table",
        headers,
        rows,
        raw_text: exText,
        language: language && language !== "auto" ? language : "en",
        confidence: 0.8,
      };
    }

    if (!extractedData || typeof extractedData !== "object") {
      extractedData = {
        type: "document",
        title: "Extracted Text",
        headers: ["Content"],
        rows: [[exText || "No data extracted"]],
        raw_text: exText,
        language: "en",
        confidence: 0.5,
      };
    }

    // Cost-saved estimate vs always using Opus
    const opusCost = COST_PER_CALL[MODEL_OPUS];
    const actualCost = (scorerUsed ? COST_PER_CALL[MODEL_HAIKU] : 0) + (COST_PER_CALL[selectedModel] ?? 0);
    const costSavedUsd = Math.max(0, opusCost - actualCost);

    const routing = {
      clarityScore,
      scoreReason,
      modelUsed: selectedModel,
      forced: validForce,
      scorerUsed,
      costSavedUsd: Number(costSavedUsd.toFixed(4)),
      actualCostUsd: Number(actualCost.toFixed(4)),
      opusCostUsd: opusCost,
    };

    extractedData._routing = routing;
    if (fileHash) extractedData._hash = fileHash;

    await supabaseAdmin.from("conversions").update({
      status: "completed",
      extracted_data: extractedData,
    }).eq("id", conversionId);

    return new Response(JSON.stringify({ success: true, data: extractedData, routing }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("extract-document error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
