import type { CatalogData } from "./catalog";
import type { PricingConfig } from "./pricing/pricingConfig";
import type { PublicPromotions } from "./promotionsShared";

/** Share requests across components and remounts; failures are never cached. */
function publicReader<T>(url: string) {
  let cached: { value: T; expires: number } | undefined;
  let pending: Promise<T> | undefined;
  return (): Promise<T> => {
    if (cached && cached.expires > Date.now()) return Promise.resolve(cached.value);
    if (pending) return pending;
    pending = fetch(url)
      .then(async (response) => {
        if (!response.ok) throw new Error(`No se pudo cargar ${url} (${response.status}).`);
        const value: T = await response.json();
        cached = { value, expires: Date.now() + 60_000 };
        return value;
      })
      .finally(() => { pending = undefined; });
    return pending;
  };
}

export const readPublicCatalog = publicReader<CatalogData>("/api/catalog");
export const readPublicPricing = publicReader<PricingConfig>("/api/pricing");
export const readPublicPromotions = publicReader<PublicPromotions>("/api/promotions");
