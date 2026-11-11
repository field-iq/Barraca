import { isBlobConfigured, loadStored, localDataPath, saveStored } from "../blobJson";
import { DEFAULT_PRICING_CONFIG, type PricingConfig, validatePricingConfig } from "./pricingConfig";

const PRICING_BLOB_PATH = "pricing/pricing.json";
const LOCAL_PRICING_PATH = localDataPath("pricing.json");

export function isPricingCloudStorageConfigured(): boolean {
  return isBlobConfigured();
}

/** `strict` is for the admin: if the storage can't be read it throws instead of returning the default prices. */
export function getPricingConfig(options?: { strict?: boolean }): Promise<PricingConfig> {
  return loadStored({
    blobPath: PRICING_BLOB_PATH,
    localPath: LOCAL_PRICING_PATH,
    parse: validatePricingConfig,
    fallback: () => structuredClone(DEFAULT_PRICING_CONFIG),
    strict: options?.strict,
  });
}

export async function savePricingConfig(value: unknown): Promise<PricingConfig> {
  const config = validatePricingConfig(value);
  await saveStored({ blobPath: PRICING_BLOB_PATH, localPath: LOCAL_PRICING_PATH, value: config });
  return config;
}
