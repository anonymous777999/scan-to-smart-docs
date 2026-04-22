// Client-side file preprocessing: HEIC→JPEG, resize, validation, hashing.
import imageCompression from "browser-image-compression";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB hard cap (Anthropic-friendly)
const MAX_DIM = 2200; // px on longest side
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif"];

export interface PreparedFile {
  file: File;
  hash: string; // sha-256 hex
}

function extOf(name: string) {
  const m = name.match(/\.[^.]+$/);
  return m ? m[0].toLowerCase() : "";
}

function isHeic(file: File) {
  const ext = extOf(file.name);
  return file.type === "image/heic" || file.type === "image/heif" || ext === ".heic" || ext === ".heif";
}

async function sha256Hex(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function prepareFile(input: File): Promise<PreparedFile> {
  // 1) Validate type
  const ext = extOf(input.name);
  const looksImage = input.type.startsWith("image/") || [".heic", ".heif", ".jpg", ".jpeg", ".png", ".webp"].includes(ext);
  if (!looksImage) throw new Error("Unsupported file type. Please upload an image (JPG, PNG, WEBP, or HEIC).");
  if (input.type && !ALLOWED_MIME.includes(input.type) && !isHeic(input)) {
    throw new Error(`Unsupported image format: ${input.type}`);
  }

  // 2) Reject absurdly huge files early (>30MB raw)
  if (input.size > 30 * 1024 * 1024) {
    throw new Error("Image is too large (over 30MB). Please use a smaller photo.");
  }

  let working: File = input;

  // 3) HEIC/HEIF → JPEG
  if (isHeic(input)) {
    const heic2any = (await import("heic2any")).default;
    const blob = (await heic2any({ blob: input, toType: "image/jpeg", quality: 0.9 })) as Blob;
    working = new File([blob], input.name.replace(/\.(heic|heif)$/i, ".jpg"), { type: "image/jpeg" });
  }

  // 4) Compress + resize if needed
  if (working.size > MAX_BYTES || working.type === "image/png") {
    try {
      const compressed = await imageCompression(working, {
        maxSizeMB: 4.5,
        maxWidthOrHeight: MAX_DIM,
        useWebWorker: true,
        fileType: "image/jpeg",
        initialQuality: 0.88,
      });
      working = new File([compressed], working.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" });
    } catch (e) {
      // If compression fails but file is already under cap, continue
      if (working.size > MAX_BYTES) throw new Error("Image is too large and could not be compressed.");
    }
  }

  if (working.size > MAX_BYTES) {
    throw new Error("Image is still too large after compression. Try a smaller photo.");
  }

  const hash = await sha256Hex(working);
  return { file: working, hash };
}
