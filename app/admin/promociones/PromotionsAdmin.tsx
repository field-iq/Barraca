"use client";

import { Image as ImageIcon, Info, Layers, Megaphone, Tag } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import type { PromotionSection, PromotionsSettings } from "@/lib/promotionsShared";
import { AnnouncementsSection } from "./AnnouncementsSection";
import { BadgesSection, type CatalogChoice } from "./BadgesSection";
import { BannersSection } from "./BannersSection";
import { NoticesSection } from "./NoticesSection";
import { PopupSection } from "./PopupSection";

const TABS: { section: PromotionSection; label: string; icon: React.ReactNode }[] = [
  { section: "popup", label: "Pop-up", icon: <Layers size={16} /> },
  { section: "announcements", label: "Barra de anuncios", icon: <Megaphone size={16} /> },
  { section: "banners", label: "Banners", icon: <ImageIcon size={16} /> },
  { section: "notices", label: "Avisos", icon: <Info size={16} /> },
  { section: "badges", label: "Sellos", icon: <Tag size={16} /> },
];

export function PromotionsAdmin({
  initialSettings,
  defaults,
  storePhotoUrl,
  catalog,
  cloudStorageConfigured,
}: {
  initialSettings: PromotionsSettings;
  defaults: PromotionsSettings;
  storePhotoUrl: string;
  catalog: CatalogChoice;
  cloudStorageConfigured: boolean;
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [tab, setTab] = useState<PromotionSection>("popup");
  const [dirty, setDirty] = useState<Partial<Record<PromotionSection, boolean>>>({});

  // Stable callbacks: each section reports in an effect, so a new function every render would loop.
  const reportDirty = useMemo(
    () =>
      Object.fromEntries(
        TABS.map(({ section }) => [
          section,
          (value: boolean) => setDirty((current) => (current[section] === value ? current : { ...current, [section]: value })),
        ]),
      ) as Record<PromotionSection, (dirty: boolean) => void>,
    [],
  );

  const shared = { onSaved: setSettings };

  return (
    <div className="space-y-6">
      <p className="max-w-3xl text-sm leading-6 text-nm-muted">
        Cada tipo de promoción tiene su pestaña y se guarda por separado. Todas se pueden pausar, y cada una puede
        mostrarse solo ciertos días de la semana o entre dos fechas.{" "}
        {cloudStorageConfigured
          ? "Los cambios se guardan en Vercel y quedan disponibles en producción."
          : "Modo local: conectá Vercel Blob antes de publicar en producción."}
      </p>

      <div role="tablist" aria-label="Tipos de promoción" className="flex max-w-full gap-1 overflow-x-auto rounded-pill p-1.5 shadow-soft-inset sm:inline-flex">
        {TABS.map(({ section, label, icon }) => (
          <button
            key={section}
            type="button"
            role="tab"
            id={`promo-tab-${section}`}
            aria-selected={tab === section}
            aria-controls={`promo-panel-${section}`}
            onClick={() => setTab(section)}
            className={cn(
              "nm-transition relative inline-flex h-10 shrink-0 items-center gap-2 rounded-pill px-4 text-sm font-semibold",
              tab === section ? "bg-nm-surface text-nm-accent shadow-soft-sm" : "text-nm-muted hover:text-nm-text",
            )}
          >
            {icon} {label}
            {dirty[section] && (
              <span className="size-2 rounded-full bg-nm-accent" title="Tiene cambios sin guardar" aria-label="Tiene cambios sin guardar" />
            )}
          </button>
        ))}
      </div>

      {/* Every panel stays mounted so unsaved edits survive switching tabs. */}
      <Panel section="popup" active={tab}>
        <PopupSection
          saved={settings.popup}
          defaults={defaults.popup}
          storePhotoUrl={storePhotoUrl}
          cloudStorageConfigured={cloudStorageConfigured}
          onDirtyChange={reportDirty.popup}
          {...shared}
        />
      </Panel>
      <Panel section="announcements" active={tab}>
        <AnnouncementsSection
          saved={settings.announcements}
          defaults={defaults.announcements}
          onDirtyChange={reportDirty.announcements}
          {...shared}
        />
      </Panel>
      <Panel section="banners" active={tab}>
        <BannersSection
          saved={settings.banners}
          defaults={defaults.banners}
          cloudStorageConfigured={cloudStorageConfigured}
          onDirtyChange={reportDirty.banners}
          {...shared}
        />
      </Panel>
      <Panel section="notices" active={tab}>
        <NoticesSection saved={settings.notices} defaults={defaults.notices} onDirtyChange={reportDirty.notices} {...shared} />
      </Panel>
      <Panel section="badges" active={tab}>
        <BadgesSection
          saved={settings.badges}
          defaults={defaults.badges}
          catalog={catalog}
          onDirtyChange={reportDirty.badges}
          {...shared}
        />
      </Panel>
    </div>
  );
}

function Panel({ section, active, children }: { section: PromotionSection; active: PromotionSection; children: React.ReactNode }) {
  return (
    <div role="tabpanel" id={`promo-panel-${section}`} aria-labelledby={`promo-tab-${section}`} hidden={active !== section}>
      {children}
    </div>
  );
}
