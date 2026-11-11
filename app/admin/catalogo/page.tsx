import { AdminStorageError } from "@/components/admin/AdminStorageError";
import { getCatalog, isCatalogCloudStorageConfigured } from "@/lib/catalogStore";
import { AdminCatalog } from "./AdminCatalog";

export const dynamic = "force-dynamic";

export default async function AdminCatalogPage() {
  let catalog;
  try {
    catalog = await getCatalog({ strict: true });
  } catch {
    return <AdminStorageError title="Catálogo" active="catalogo" externalHref="/" externalLabel="Ver tienda" />;
  }

  return (
    <AdminCatalog
      initialCatalog={catalog}
      cloudStorageConfigured={isCatalogCloudStorageConfigured()}
    />
  );
}
