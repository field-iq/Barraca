"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PromoBannerCard } from "@/components/marketing/promo-banner-card";
import { cn } from "@/lib/cn";
import type { Language } from "@/lib/i18n/translations";
import {
  BANNER_LIMITS,
  BANNER_POSITIONS,
  type BannerPosition,
  type BannerPromo,
  type BannerText,
  type PromotionsSettings,
} from "@/lib/promotionsShared";
import { ImageField, SaveBar, checkImageFile, resizeImage, uploadPromoImage, useObjectUrl } from "./adminShared";
import { ListEditor, newId } from "./ListEditor";
import { BannerPreview } from "./preview";
import { SectionHeader, useListSection } from "./useListSection";

const MAX_BANNER_SIDE = 1800;

const createBanner = (): BannerPromo => ({
  id: newId(),
  enabled: true,
  weekdays: [],
  startsAt: null,
  endsAt: null,
  position: "top",
  imageUrl: null,
  href: "/catalogo",
  es: { eyebrow: "", title: "", body: "", cta: "Ver catálogo" },
  en: { eyebrow: "", title: "", body: "", cta: "View catalog" },
});

export function BannersSection({
  saved,
  defaults,
  cloudStorageConfigured,
  onSaved,
  onDirtyChange,
}: {
  saved: BannerPromo[];
  defaults: BannerPromo[];
  cloudStorageConfigured: boolean;
  onSaved: (settings: PromotionsSettings) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  // Pictures picked but not uploaded yet, by banner id. They go up when the section is saved.
  const [files, setFiles] = useState<Record<string, File>>({});
  const [previewLanguage, setPreviewLanguage] = useState<Language>("es");
  const section = useListSection({
    section: "banners",
    saved,
    defaults,
    onSaved,
    onDirtyChange,
    extraDirty: Object.keys(files).length > 0,
  });
  const { state } = section;

  async function uploadPending(items: BannerPromo[]): Promise<BannerPromo[]> {
    return Promise.all(
      items.map(async (banner) => {
        const file = files[banner.id];
        if (!file) return banner;
        const url = await uploadPromoImage(
          await resizeImage(file, MAX_BANNER_SIDE, "image/jpeg"),
          `banner-${crypto.randomUUID()}.jpg`,
          cloudStorageConfigured,
        );
        return { ...banner, imageUrl: url };
      }),
    );
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Banners de la página de inicio">
        Son franjas grandes con foto, título y botón que van entre las secciones del inicio, por ejemplo para una
        campaña. Elegís en qué lugar va cada una y qué días o fechas se muestra.
      </SectionHeader>

      {section.alert}

      <div className="flex items-center gap-2 text-sm">
        <span className="text-nm-muted">Ver las vistas previas en:</span>
        {(["es", "en"] as const).map((language) => (
          <button
            key={language}
            type="button"
            aria-pressed={previewLanguage === language}
            onClick={() => setPreviewLanguage(language)}
            className={cn(
              "nm-transition h-9 rounded-pill px-4 text-sm font-semibold",
              previewLanguage === language ? "text-nm-accent shadow-soft-inset-sm" : "text-nm-muted shadow-soft-sm hover:text-nm-text",
            )}
          >
            {language === "es" ? "Español" : "English"}
          </button>
        ))}
      </div>

      <ListEditor
        items={section.items}
        onChange={(items) => {
          section.setItems(items);
          // Forget pictures of banners that were removed.
          setFiles((current) => Object.fromEntries(Object.entries(current).filter(([id]) => items.some((item) => item.id === id))));
        }}
        createItem={createBanner}
        addLabel="Agregar banner"
        emptyText="Todavía no hay banners. Agregá uno para mostrar una campaña en el inicio."
        itemTitle={(item, index) => item.es.title || `Banner ${index + 1}`}
        disabled={state.busy}
        renderPreview={(item, language) => <BannerPreviewWithFile banner={item} file={files[item.id] ?? null} language={language} />}
        renderFields={(item, update) => (
          <BannerFields
            banner={item}
            update={update}
            file={files[item.id] ?? null}
            onFile={(file) =>
              setFiles((current) => {
                const next = { ...current };
                if (file) next[item.id] = file;
                else delete next[item.id];
                return next;
              })
            }
            onError={state.fail}
            language={previewLanguage}
            disabled={state.busy}
          />
        )}
      />

      <SaveBar
        dirty={section.dirty}
        busy={state.busy}
        onSave={() =>
          section.publish({
            prepare: uploadPending,
            after: () => setFiles({}),
            message: "Cambios publicados. Los banners pueden tardar hasta un minuto en actualizarse en el sitio.",
          })
        }
        onRestore={
          section.isDefault
            ? undefined
            : () =>
                section.restore({
                  confirm: "¿Quitar todos los banners? Se pierden los que cargaste.",
                  message: "Se quitaron todos los banners.",
                  after: () => setFiles({}),
                })
        }
        restoreLabel="Quitar todos"
      />
    </div>
  );
}

/** The preview uses the picture picked in this session even though it hasn't been uploaded yet. */
function BannerPreviewWithFile({ banner, file, language }: { banner: BannerPromo; file: File | null; language: Language }) {
  const filePreview = useObjectUrl(file);
  return <BannerPreview banner={{ ...banner, imageUrl: filePreview ?? banner.imageUrl }} language={language} />;
}

function BannerFields({
  banner,
  update,
  file,
  onFile,
  onError,
  language,
  disabled,
}: {
  banner: BannerPromo;
  update: (patch: Partial<BannerPromo>) => void;
  file: File | null;
  onFile: (file: File | null) => void;
  onError: (message: string) => void;
  language: Language;
  disabled: boolean;
}) {
  const filePreview = useObjectUrl(file);
  const shownImage = filePreview ?? banner.imageUrl;

  return (
    <>
      <FormField label="Dónde va" htmlFor={`${banner.id}-position`}>
        <Select
          id={`${banner.id}-position`}
          value={banner.position}
          disabled={disabled}
          options={BANNER_POSITIONS.map(({ value, label }) => ({ value, label }))}
          onChange={(event) => update({ position: event.target.value as BannerPosition })}
        />
      </FormField>

      <div className="grid gap-4 md:grid-cols-2">
        <TextFields label="Español" idPrefix={`${banner.id}-es`} value={banner.es} onChange={(es) => update({ es })} disabled={disabled} />
        <TextFields label="English" idPrefix={`${banner.id}-en`} value={banner.en} onChange={(en) => update({ en })} disabled={disabled} />
      </div>

      <FormField
        label="Link del botón"
        htmlFor={`${banner.id}-href`}
        hint="Una página del sitio (por ejemplo /catalogo) o un link que empiece con https://. Sirve para los dos idiomas."
      >
        <Input
          id={`${banner.id}-href`}
          value={banner.href}
          placeholder="/catalogo"
          disabled={disabled}
          onChange={(event) => update({ href: event.target.value })}
        />
      </FormField>

      <ImageField
        label="Foto de fondo (opcional)"
        hint="JPG, PNG o WebP · mejor apaisada. Sin foto, el banner lleva un panel de color."
        shape="picture"
        url={shownImage}
        removable={shownImage !== null}
        file={file}
        isNew={filePreview !== null}
        disabled={disabled}
        onPick={(selected) => {
          if (!selected) return onFile(null);
          const checked = checkImageFile(selected);
          if ("error" in checked) return onError(checked.error);
          onFile(checked.file);
        }}
        onRemove={() => {
          onFile(null);
          update({ imageUrl: null });
        }}
      />

      <div>
        <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-nm-muted">Vista previa</p>
        {banner.es.title ? (
          <PromoBannerCard banner={{ ...banner, imageUrl: shownImage }} language={language} preview />
        ) : (
          <p className="rounded-soft p-4 text-sm text-nm-muted shadow-soft-inset">Escribí el título para ver el banner.</p>
        )}
      </div>
    </>
  );
}

function TextFields({
  label,
  idPrefix,
  value,
  onChange,
  disabled,
}: {
  label: string;
  idPrefix: string;
  value: BannerText;
  onChange: (next: BannerText) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-nm-muted">{label}</p>
      <FormField label="Etiqueta" htmlFor={`${idPrefix}-eyebrow`} hint="Frase corta arriba del título. Opcional.">
        <Input
          id={`${idPrefix}-eyebrow`}
          value={value.eyebrow}
          maxLength={BANNER_LIMITS.eyebrow}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, eyebrow: event.target.value })}
        />
      </FormField>
      <FormField label="Título" htmlFor={`${idPrefix}-title`}>
        <Input
          id={`${idPrefix}-title`}
          value={value.title}
          maxLength={BANNER_LIMITS.title}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, title: event.target.value })}
        />
      </FormField>
      <FormField label="Texto" htmlFor={`${idPrefix}-body`} hint={`${value.body.length} / ${BANNER_LIMITS.body}`}>
        <Textarea
          id={`${idPrefix}-body`}
          value={value.body}
          maxLength={BANNER_LIMITS.body}
          rows={3}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, body: event.target.value })}
        />
      </FormField>
      <FormField label="Texto del botón" htmlFor={`${idPrefix}-cta`} hint="Si lo dejás vacío, no lleva botón.">
        <Input
          id={`${idPrefix}-cta`}
          value={value.cta}
          maxLength={BANNER_LIMITS.cta}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, cta: event.target.value })}
        />
      </FormField>
    </div>
  );
}
