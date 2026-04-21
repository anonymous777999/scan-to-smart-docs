import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.101.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

    if (!lovableApiKey) {
      return new Response(JSON.stringify({ error: "AI service not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create authenticated client to verify user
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

    const { conversionId, filePath, language, docType } = await req.json();
    if (!conversionId || !filePath) {
      return new Response(JSON.stringify({ error: "Missing conversionId or filePath" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const langHint = language && language !== "auto" ? ` The document is in ${language} language. Extract text in that language.` : "";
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

    // Update status to processing
    await supabaseAdmin.from("conversions").update({ status: "processing" }).eq("id", conversionId);

    // Download image from storage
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

    // Convert to base64 (chunked to avoid call stack overflow on large files)
    const arrayBuffer = await fileData.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    let binary = "";
    const chunkSize = 0x8000; // 32KB chunks
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize) as unknown as number[]);
    }
    const base64 = btoa(binary);
    const mimeType = fileData.type || "image/jpeg";

    // Call AI to extract data
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content: `You are a document extraction AI. Analyze the image and extract ALL text, tables, forms, and structured data.${langHint}${typeHint} Return a JSON object with:
- "type": one of "table", "invoice", "form", "receipt", "handwritten", "document"
- "title": a short title describing the document
- "headers": array of column headers (for tables) or field names
- "rows": array of arrays with the data values (for tables) or array of objects with field:value pairs
- "raw_text": the full extracted text
- "language": detected language code (e.g. "en", "hi", "mr")
- "confidence": number 0-1 indicating extraction confidence
Return ONLY valid JSON, no markdown.`,
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Extract all structured data from this image." },
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${base64}` },
              },
            ],
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "extract_document_data",
              description: "Extract structured data from a document image",
              parameters: {
                type: "object",
                properties: {
                  type: { type: "string", enum: ["table", "invoice", "form", "receipt", "handwritten", "document"] },
                  title: { type: "string" },
                  headers: { type: "array", items: { type: "string" } },
                  rows: { type: "array", items: { type: "array", items: { type: "string" } } },
                  raw_text: { type: "string" },
                  language: { type: "string" },
                  confidence: { type: "number" },
                },
                required: ["type", "title", "headers", "rows", "raw_text", "language", "confidence"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "extract_document_data" } },
      }),
    });

    if (!aiResponse.ok) {
      const statusCode = aiResponse.status;
      let errorMsg = "AI extraction failed";
      if (statusCode === 429) errorMsg = "Rate limit exceeded. Please try again later.";
      if (statusCode === 402) errorMsg = "AI credits exhausted. Please add funds.";

      await supabaseAdmin.from("conversions").update({
        status: "failed",
        error_message: errorMsg,
      }).eq("id", conversionId);

      return new Response(JSON.stringify({ error: errorMsg }), {
        status: statusCode,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResponse.json();
    let extractedData;

    try {
      const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
      if (toolCall?.function?.arguments) {
        extractedData = JSON.parse(toolCall.function.arguments);
      } else {
        // Fallback: try parsing from content
        const content = aiData.choices?.[0]?.message?.content || "";
        extractedData = JSON.parse(content);
      }
    } catch {
      extractedData = {
        type: "document",
        title: "Extracted Text",
        headers: ["Content"],
        rows: [[aiData.choices?.[0]?.message?.content || "No data extracted"]],
        raw_text: aiData.choices?.[0]?.message?.content || "",
        language: "en",
        confidence: 0.5,
      };
    }

    // Update conversion with results
    await supabaseAdmin.from("conversions").update({
      status: "completed",
      extracted_data: extractedData,
    }).eq("id", conversionId);

    return new Response(JSON.stringify({ success: true, data: extractedData }), {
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
