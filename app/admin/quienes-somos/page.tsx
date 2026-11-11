import { AdminShell } from "@/components/admin/AdminShell";
import { AdminStorageError } from "@/components/admin/AdminStorageError";
import { DEFAULT_ABOUT, getAboutSettings } from "@/lib/aboutStore";
import { isCatalogCloudStorageConfigured } from "@/lib/catalogStore";
import { AboutForm } from "./AboutForm";

export const dynamic = "force-dynamic";

export default async function AdminAboutPage() {
  let settings;
  try {
    settings = await getAboutSettings({ strict: true });
  } catch {
    return (
      <AdminStorageError title="Quiénes somos" active="about" externalHref="/quienes-somos" externalLabel="Ver en el sitio" />
    );
  }

  return (
    <AdminShell title="Quiénes somos" active="about" externalHref="/quienes-somos" externalLabel="Ver en el sitio">
      <AboutForm
        initialSettings={settings}
        defaults={DEFAULT_ABOUT}
        cloudStorageConfigured={isCatalogCloudStorageConfigured()}
      />
    </AdminShell>
  );
}
