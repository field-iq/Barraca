import { AdminShell } from "@/components/admin/AdminShell";
import { AdminStorageError } from "@/components/admin/AdminStorageError";
import { isCatalogCloudStorageConfigured } from "@/lib/catalogStore";
import { getHeroSettings } from "@/lib/heroStore";
import { HeroVideoForm } from "./HeroVideoForm";

export const dynamic = "force-dynamic";

export default async function AdminVideoPage() {
  let settings;
  try {
    settings = await getHeroSettings({ strict: true });
  } catch {
    return <AdminStorageError title="Video del inicio" active="video" externalHref="/" externalLabel="Ver inicio" />;
  }

  return (
    <AdminShell title="Video del inicio" active="video" externalHref="/" externalLabel="Ver inicio">
      <HeroVideoForm initialSettings={settings} cloudStorageConfigured={isCatalogCloudStorageConfigured()} />
    </AdminShell>
  );
}
