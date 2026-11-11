import { promises as fs } from "node:fs";
import path from "node:path";
import { BlobNotFoundError, head, put } from "@vercel/blob";
import { revalidateTag, unstable_cache } from "next/cache";

/**
 * Shared JSON storage for the admin-editable settings (catalog, promotions, hero, ...).
 *
 * Production keeps each document in Vercel Blob; development keeps it in `.data/`.
 *
 * Two things this module exists to guarantee:
 * 1. Few Blob operations. Reads go through the Next data cache (one `head` + one `fetch` per
 *    document per day, or right after a save), instead of one per page render.
 * 2. Failures are never silent. A public page that can't read Blob falls back to the bundled
 *    defaults (and logs why), but the admin reads in `strict` mode and refuses to continue, so a
 *    failed read can never be saved back over the real data.
 */

export const BLOB_UNAVAILABLE_MESSAGE =
  "No se pudo leer el almacenamiento (Vercel Blob). Por seguridad no se muestran ni se guardan cambios hasta que vuelva a funcionar.";

const CACHE_SECONDS = 24 * 60 * 60;
const RETRY_AFTER_FAILURE_MS = 60_000;

export function isBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export class BlobReadError extends Error {
  constructor(blobPath: string, cause: unknown) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    super(`No se pudo leer "${blobPath}" de Vercel Blob: ${reason}`);
    this.name = "BlobReadError";
    this.cause = cause;
  }
}

type Snapshot = { found: false } | { found: true; data: unknown };

const tagFor = (blobPath: string) => `blob:${blobPath}`;

// Collapse concurrent cold reads within a server instance, including cache revalidations.
const pendingReads = new Map<string, Promise<Snapshot>>();

function fetchSnapshot(blobPath: string): Promise<Snapshot> {
  const pending = pendingReads.get(blobPath);
  if (pending) return pending;
  const request = fetchUncachedSnapshot(blobPath).finally(() => {
    if (pendingReads.get(blobPath) === request) pendingReads.delete(blobPath);
  });
  pendingReads.set(blobPath, request);
  return request;
}

async function fetchUncachedSnapshot(blobPath: string): Promise<Snapshot> {
  try {
    const metadata = await head(blobPath);
    const response = await fetch(`${metadata.url}?version=${encodeURIComponent(metadata.etag)}`, {
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return { found: true, data: await response.json() };
  } catch (error) {
    // Only a missing document means "nothing saved yet". Anything else must not look like that.
    if (error instanceof BlobNotFoundError) return { found: false };
    throw error;
  }
}

const cachedReaders = new Map<string, () => Promise<Snapshot>>();

function cachedReader(blobPath: string): () => Promise<Snapshot> {
  let reader = cachedReaders.get(blobPath);
  if (!reader) {
    // unstable_cache never stores a thrown error, so a failed read is retried instead of cached.
    reader = unstable_cache(() => fetchSnapshot(blobPath), ["blob-json", blobPath], {
      revalidate: CACHE_SECONDS,
      tags: [tagFor(blobPath)],
    });
    cachedReaders.set(blobPath, reader);
  }
  return reader;
}

/** After a failed read, stop hitting Blob for a minute so a blocked store isn't hammered. */
const recentFailures = new Map<string, { at: number; error: BlobReadError }>();

async function readSnapshot(blobPath: string): Promise<Snapshot> {
  const failure = recentFailures.get(blobPath);
  if (failure && Date.now() - failure.at < RETRY_AFTER_FAILURE_MS) throw failure.error;

  try {
    const snapshot = await cachedReader(blobPath)();
    recentFailures.delete(blobPath);
    return snapshot;
  } catch (cause) {
    const error = new BlobReadError(blobPath, cause);
    recentFailures.set(blobPath, { at: Date.now(), error });
    console.error(`[blob] ${error.message}`);
    throw error;
  }
}

interface LoadOptions<T> {
  blobPath: string;
  localPath: string;
  parse: (value: unknown) => T;
  fallback: () => T;
  /** Admin reads: if Blob can't be read, throw instead of returning the bundled defaults. */
  strict?: boolean;
}

export function localDataPath(fileName: string): string {
  return path.join(process.cwd(), ".data", fileName);
}

export async function loadStored<T>({ blobPath, localPath, parse, fallback, strict }: LoadOptions<T>): Promise<T> {
  if (isBlobConfigured()) {
    try {
      const snapshot = await readSnapshot(blobPath);
      if (snapshot.found) return parse(snapshot.data);
    } catch (error) {
      if (strict) throw error;
      if (!(error instanceof BlobReadError)) console.error(`[blob] "${blobPath}" tiene un formato inválido:`, error);
    }
  }

  try {
    return parse(JSON.parse(await fs.readFile(localPath, "utf8")));
  } catch {
    return fallback();
  }
}

interface SaveOptions {
  blobPath: string;
  localPath: string;
  value: unknown;
}

export async function saveStored({ blobPath, localPath, value }: SaveOptions): Promise<void> {
  if (isBlobConfigured()) {
    await put(blobPath, JSON.stringify(value), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      contentType: "application/json",
    });
    recentFailures.delete(blobPath);
    try {
      revalidateTag(tagFor(blobPath));
    } catch (error) {
      console.error("[blob] No se pudo invalidar la caché:", error);
    }
    return;
  }

  if (process.env.VERCEL) {
    throw new Error("Conectá Vercel Blob antes de guardar cambios en producción.");
  }

  await fs.mkdir(path.dirname(localPath), { recursive: true });
  await fs.writeFile(localPath, JSON.stringify(value, null, 2), "utf8");
}
