import { AdminShell } from "@/components/admin/AdminShell";
import { getCatalog, isCatalogCloudStorageConfigured } from "@/lib/catalogStore";
import { DEFAULT_PROMOTIONS } from "@/lib/promotionsShared";
import { getPromotions } from "@/lib/promotionsStore";
import { getStorePhotoSettings } from "@/lib/storePhotoStore";
import { PromotionsAdmin } from "./PromotionsAdmin";

export const dynamic = "force-dynamic";

export default async function AdminPromotionsPage() {
  const [settings, storePhoto, catalog] = await Promise.all([getPromotions(), getStorePhotoSettings(), getCatalog()]);

  return (
    <AdminShell title="Promociones" active="promos" externalHref="/" externalLabel="Ver el sitio">
      <PromotionsAdmin
        initialSettings={settings}
        defaults={DEFAULT_PROMOTIONS}
        storePhotoUrl={storePhoto.photoUrl}
        catalog={{
          // Hidden items can still be stamped: they may be made visible again later.
          categories: [...catalog.categories]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map(({ id, name }) => ({ id, name })),
          products: [...catalog.products]
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map(({ id, name, categoryId, images }) => ({ id, name, categoryId, image: images[0] ?? null })),
        }}
        cloudStorageConfigured={isCatalogCloudStorageConfigured()}
      />
    </AdminShell>
  );
}
