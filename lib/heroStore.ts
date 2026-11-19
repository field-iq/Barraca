import { loadStored, localDataPath, saveStored } from "./blobJson";

export interface HeroSettings {
  videoUrl: string;
  posterUrl: string | null;
  updatedAt: string | null;
}

export const DEFAULT_HERO: HeroSettings = {
  videoUrl: "/hero.mp4",
  posterUrl: "/hero-poster.jpg",
  updatedAt: null,
};

/** 720p encode of the bundled default video, served to phones instead of the 1080p file. */
export const DEFAULT_HERO_MOBILE_VIDEO = "/hero-mobile.mp4";

const HERO_BLOB_PATH = "site/hero.json";
const LOCAL_HERO_PATH = localDataPath("hero.json");
const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;
const LOCAL_UPLOAD = /^\/uploads\/hero\/[a-z0-9._-]+$/i;

/** Accepts only the bundled default, local dev uploads, or files in our own Blob store. */
export function isAllowedHeroUrl(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (value === DEFAULT_HERO.videoUrl ||
      value === DEFAULT_HERO.posterUrl ||
      LOCAL_UPLOAD.test(value) ||
      BLOB_HOST.test(value))
  );
}

export function parseHeroSettings(value: unknown): HeroSettings {
  const data = (value ?? {}) as Record<string, unknown>;
  if (!isAllowedHeroUrl(data.videoUrl)) return structuredClone(DEFAULT_HERO);
  return {
    videoUrl: data.videoUrl,
    posterUrl: isAllowedHeroUrl(data.posterUrl) ? data.posterUrl : null,
    updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : null,
  };
}

/** `strict` is for the admin: if the storage can't be read it throws instead of returning the bundled video. */
export function getHeroSettings(options?: { strict?: boolean }): Promise<HeroSettings> {
  return loadStored({
    blobPath: HERO_BLOB_PATH,
    localPath: LOCAL_HERO_PATH,
    parse: parseHeroSettings,
    fallback: () => structuredClone(DEFAULT_HERO),
    strict: options?.strict,
  });
}

export async function saveHeroSettings(input: { videoUrl: unknown; posterUrl: unknown }): Promise<HeroSettings> {
  if (!isAllowedHeroUrl(input.videoUrl)) throw new Error("El video no es válido.");
  const settings: HeroSettings = {
    videoUrl: input.videoUrl,
    posterUrl: isAllowedHeroUrl(input.posterUrl) ? input.posterUrl : null,
    updatedAt: new Date().toISOString(),
  };

  await saveStored({ blobPath: HERO_BLOB_PATH, localPath: LOCAL_HERO_PATH, value: settings });
  return settings;
}
