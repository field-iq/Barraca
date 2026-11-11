import { IMAGE_MAX_SIDE, IMAGE_MAX_SOURCE_BYTES, IMAGE_TARGET_BYTES } from "./imageUploadPolicy";

/** Compress before sending any bytes to Vercel. Keeps transparency and phone orientation. */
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
      for (const quality of [0.8, 0.7, 0.6]) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
        if (!blob || blob.type !== "image/webp") {
          throw new Error("Este navegador no permite comprimir en WebP. Usá una versión reciente de Chrome, Edge, Firefox o Safari.");
        }
        if (blob.size <= IMAGE_TARGET_BYTES) return blob;
      }
      side *= 0.8;
    }
    throw new Error("No se pudo reducir lo suficiente la imagen. Elegí una foto más pequeña.");
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}
