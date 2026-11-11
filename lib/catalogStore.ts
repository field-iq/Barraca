import { isBlobConfigured, loadStored, localDataPath, saveStored } from "./blobJson";
import {
  DEFAULT_CATALOG,
  type CatalogData,
  validateCatalog,
} from "./catalog";

const CATALOG_BLOB_PATH = "catalog/catalog.json";
const LOCAL_CATALOG_PATH = localDataPath("catalog.json");

export function isCatalogCloudStorageConfigured(): boolean {
  return isBlobConfigured();
}

/** `strict` is for the admin: if the storage can't be read it throws instead of returning the bundled catalog. */
export function getCatalog(options?: { strict?: boolean }): Promise<CatalogData> {
  return loadStored({
    blobPath: CATALOG_BLOB_PATH,
    localPath: LOCAL_CATALOG_PATH,
    parse: validateCatalog,
    fallback: () => structuredClone(DEFAULT_CATALOG),
    strict: options?.strict,
  });
}

export async function saveCatalog(value: unknown): Promise<CatalogData> {
  const catalog = validateCatalog(value);
  await saveStored({ blobPath: CATALOG_BLOB_PATH, localPath: LOCAL_CATALOG_PATH, value: catalog });
  return catalog;
}
