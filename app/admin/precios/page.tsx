import {
  getPricingConfig,
  isPricingCloudStorageConfigured,
} from "@/lib/pricing/pricingStore";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminStorageError } from "@/components/admin/AdminStorageError";
import { PricingForm } from "./PricingForm";

export const dynamic = "force-dynamic";

export default async function AdminPreciosPage() {
  let config;
  try {
    config = await getPricingConfig({ strict: true });
  } catch {
    return (
      <AdminStorageError title="Muebles a medida" active="precios" externalHref="/catalogo#a-medida" externalLabel="Ver cotizador" />
    );
  }

  return (
    <AdminShell title="Muebles a medida" active="precios" externalHref="/catalogo#a-medida" externalLabel="Ver cotizador">
      <PricingForm
        initialConfig={config}
        cloudStorageConfigured={isPricingCloudStorageConfigured()}
      />
    </AdminShell>
  );
}
