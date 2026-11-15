import { IMAGE_MAX_SIDE, IMAGE_MAX_SOURCE_BYTES, IMAGE_TARGET_BYTES } from "./imageUploadPolicy";

const EXTENSIONS: Record<string, string> = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg" };

/** File extension matching the format optimizeImage actually produced. */
export function imageExtension(blob: Blob): string {
  return EXTENSIONS[blob.type] ?? "jpg";
}

function encode(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Compress before sending any bytes to Vercel. Keeps phone orientation.
 * Prefers WebP (keeps transparency). Browsers that can't encode WebP (Safari on iPhone)
 * fall back to PNG for small images that may be transparent, otherwise to JPEG.
 */
export async function optimizeImage(file: File, maxSide = IMAGE_MAX_SIDE): Promise<Blob> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Usá una imagen JPG, PNG o WebP.");
  }
  if (file.size > IMAGE_MAX_SOURCE_BYTES) throw new Error("La imagen supera los 30 MB.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("No se pudo leer la imagen. Probá con otro archivo JPG, PNG o WebP.");
  }
  const canvas = document.createElement("canvas");
  const mayHaveTransparency = file.type !== "image/jpeg";
  let webpSupported = true;
  try {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("El navegador no pudo preparar la imagen.");
    let side = Math.min(maxSide, IMAGE_MAX_SIDE);
    // Lower quality first, then dimensions. No original is uploaded if compression fails.
    for (let attempt = 0; attempt < 5; attempt++) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      if (webpSupported) {
        for (const quality of [0.8, 0.7, 0.6]) {
          const blob = await encode(canvas, "image/webp", quality);
          // Unsupported formats come back as PNG (or null) instead of failing.
          if (!blob || blob.type !== "image/webp") {
            webpSupported = false;
            break;
          }
          if (blob.size <= IMAGE_TARGET_BYTES) return blob;
        }
      }

      if (!webpSupported) {
        if (mayHaveTransparency) {
          const png = await encode(canvas, "image/png");
          if (png && png.type === "image/png" && png.size <= IMAGE_TARGET_BYTES) return png;
        }
        // JPEG has no transparency: paint it on white instead of letting it turn black.
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        for (const quality of [0.8, 0.7, 0.6]) {
          const blob = await encode(canvas, "image/jpeg", quality);
          if (!blob) throw new Error("El navegador no pudo comprimir la imagen. Probá con otra foto.");
          if (blob.size <= IMAGE_TARGET_BYTES) return blob;
        }
      }
      side *= 0.8;
    }
    throw new Error("No se pudo reducir lo suficiente la imagen. Elegí una foto más pequeña.");
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}
