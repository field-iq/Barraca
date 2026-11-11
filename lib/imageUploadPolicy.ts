/** Shared by browser compression and upload endpoints. */
export const IMAGE_MAX_SOURCE_BYTES = 30 * 1024 * 1024;
export const IMAGE_MAX_UPLOAD_BYTES = 1024 * 1024;
export const IMAGE_TARGET_BYTES = 450 * 1024;
export const IMAGE_MAX_SIDE = 1600;
// Each upload gets a new URL; existing media are never overwritten.
export const MEDIA_CACHE_SECONDS = 365 * 24 * 60 * 60;
