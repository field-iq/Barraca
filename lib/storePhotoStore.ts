import { loadStored, localDataPath, saveStored } from "./blobJson";

export interface StorePhotoSettings {
  photoUrl: string;
  updatedAt: string | null;
}

export const DEFAULT_STORE_PHOTO: StorePhotoSettings = {
  photoUrl: "/local-tigre.jpg",
  updatedAt: null,
};

const STORE_PHOTO_BLOB_PATH = "site/store-photo.json";
const LOCAL_STORE_PHOTO_PATH = localDataPath("store-photo.json");
const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;
const LOCAL_UPLOAD = /^\/uploads\/local\/[a-z0-9._-]+$/i;

/** Accepts only the bundled default, local dev uploads, or files in a Vercel Blob store. */
export function isAllowedStorePhotoUrl(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (value === DEFAULT_STORE_PHOTO.photoUrl || LOCAL_UPLOAD.test(value) || BLOB_HOST.test(value))
  );
}

export function parseStorePhotoSettings(value: unknown): StorePhotoSettings {
  const data = (value ?? {}) as Record<string, unknown>;
  if (!isAllowedStorePhotoUrl(data.photoUrl)) return structuredClone(DEFAULT_STORE_PHOTO);
  return {
    photoUrl: data.photoUrl,
    updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : null,
  };
}

/** `strict` is for the admin: if the storage can't be read it throws instead of returning the bundled photo. */
export function getStorePhotoSettings(options?: { strict?: boolean }): Promise<StorePhotoSettings> {
  return loadStored({
    blobPath: STORE_PHOTO_BLOB_PATH,
    localPath: LOCAL_STORE_PHOTO_PATH,
    parse: parseStorePhotoSettings,
    fallback: () => structuredClone(DEFAULT_STORE_PHOTO),
    strict: options?.strict,
  });
}

export async function saveStorePhotoSettings(input: { photoUrl: unknown }): Promise<StorePhotoSettings> {
  if (!isAllowedStorePhotoUrl(input.photoUrl)) throw new Error("La foto no es válida.");
  const settings: StorePhotoSettings = {
    photoUrl: input.photoUrl,
    updatedAt: new Date().toISOString(),
  };

  await saveStored({ blobPath: STORE_PHOTO_BLOB_PATH, localPath: LOCAL_STORE_PHOTO_PATH, value: settings });
  return settings;
}
