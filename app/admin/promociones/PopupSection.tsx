"use client";

import { Eye } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert } from "@/components/feedback/alert";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { PromoPopupCard } from "@/components/marketing/promo-popup";
import {
  POPUP_LIMITS,
  isPopupScheduledNow,
  type PopupFrequency,
  type PopupPromo,
  type PopupText,
  type PromotionsSettings,
} from "@/lib/promotionsShared";
import type { Language } from "@/lib/i18n/translations";
import {
  ImageField,
  SaveBar,
  SchedulePicker,
  checkImageFile,
  putPromotions,
  resizeImage,
  restorePromotionSection,
  uploadPromoImage,
  useNow,
  useObjectUrl,
  useSaveState,
} from "./adminShared";

const MAX_PICTURE_SIDE = 1600;
const MAX_LOGO_SIDE = 600;

const FREQUENCY_OPTIONS: { value: PopupFrequency; label: string }[] = [
  { value: "session", label: "Una vez por visita" },
  { value: "day", label: "Una vez por día" },
];

export function PopupSection({
  saved,
  defaults,
  storePhotoUrl,
  cloudStorageConfigured,
  onSaved,
  onDirtyChange,
}: {
  saved: PopupPromo;
  defaults: PopupPromo;
  /** The photo of the store (Admin → Local), used as the backdrop when the pop-up has no picture of its own. */
  storePhotoUrl: string;
  cloudStorageConfigured: boolean;
  onSaved: (settings: PromotionsSettings) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [popup, setPopup] = useState<PopupPromo>(saved);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [previewLanguage, setPreviewLanguage] = useState<Language | null>(null);
  const state = useSaveState();
  const now = useNow();

  const imagePreview = useObjectUrl(imageFile);
  const logoPreview = useObjectUrl(logoFile);
  const ownImage = imagePreview ?? popup.imageUrl;
  const shownImage = ownImage ?? storePhotoUrl;
  const shownLogo = logoPreview ?? popup.logoUrl;

  const dirty = imageFile !== null || logoFile !== null || JSON.stringify(popup) !== JSON.stringify(saved);
  const isDefault = JSON.stringify(saved) === JSON.stringify(defaults);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  const update = (patch: Partial<PopupPromo>) => setPopup((current) => ({ ...current, ...patch }));

  function pick(selected: File | undefined, set: (file: File | null) => void) {
    state.clear();
    if (!selected) return set(null);
    const checked = checkImageFile(selected);
    if ("error" in checked) {
      set(null);
      return state.fail(checked.error);
    }
    set(checked.file);
  }

  function adopt(settings: PromotionsSettings) {
    setPopup(settings.popup);
    setImageFile(null);
    setLogoFile(null);
    onSaved(settings);
  }

  async function publish() {
    state.start();
    try {
      let { imageUrl, logoUrl } = popup;
      if (imageFile) {
        imageUrl = await uploadPromoImage(await resizeImage(imageFile, MAX_PICTURE_SIDE, "image/jpeg"), `popup-${crypto.randomUUID()}.jpg`, cloudStorageConfigured);
      }
      if (logoFile) {
        // PNG keeps the transparent background that logos usually have.
        logoUrl = await uploadPromoImage(await resizeImage(logoFile, MAX_LOGO_SIDE, "image/png"), `popup-logo-${crypto.randomUUID()}.png`, cloudStorageConfigured);
      }
      const settings = await putPromotions({ popup: { ...popup, imageUrl, logoUrl } });
      adopt(settings);
      state.succeed(
        settings.popup.enabled
          ? "Cambios publicados. El pop-up puede tardar hasta un minuto en verse en el sitio."
          : "Cambios guardados. El pop-up está desactivado, así que todavía no se muestra.",
      );
    } catch (error) {
      state.fail(error instanceof Error ? error.message : "No se pudo publicar el pop-up.");
    }
  }

  async function restore() {
    if (!window.confirm("¿Volver al pop-up original? Se pierden tus textos, las imágenes y los días elegidos, y queda desactivado.")) return;
    state.start();
    try {
      adopt(await restorePromotionSection("popup"));
      state.succeed("Se restauró el pop-up original (desactivado).");
    } catch (error) {
      state.fail(error instanceof Error ? error.message : "No se pudo restaurar.");
    }
  }

  const note = !now
    ? null
    : !popup.enabled
      ? "Está desactivado: no se muestra en el sitio."
      : isPopupScheduledNow(popup, now)
        ? "Con estos datos, hoy se muestra."
        : "Con estos datos, hoy no se muestra (por el día de la semana o las fechas).";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl text-nm-text sm:text-3xl">Pop-up de bienvenida</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-nm-muted">
          Es el cartel que aparece cuando alguien entra al sitio, por ejemplo para avisar de las cuotas sin interés.
          Podés activarlo o pausarlo, cambiar los textos, la imagen y el logo, y elegir qué días se muestra.
        </p>
      </div>

      {state.message && <Alert tone={state.status === "success" ? "success" : "warning"} title={state.message} />}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="space-y-8">
          <TextBlock label="Español" idPrefix="popup-es" value={popup.es} onChange={(es) => update({ es })} disabled={state.busy} />
          <TextBlock label="English" idPrefix="popup-en" value={popup.en} onChange={(en) => update({ en })} disabled={state.busy} />
          <section className="rounded-soft-lg p-5 shadow-soft sm:p-6">
            <FormField
              label="Link del botón"
              htmlFor="popup-href"
              hint="Una página del sitio (por ejemplo /catalogo) o un link completo que empiece con https://. Sirve para los dos idiomas."
            >
              <Input
                id="popup-href"
                value={popup.ctaHref}
                disabled={state.busy}
                placeholder="/catalogo"
                onChange={(event) => update({ ctaHref: event.target.value })}
              />
            </FormField>
          </section>
        </div>

        <div className="space-y-8">
          <section className="space-y-3 rounded-soft-lg p-5 shadow-soft">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-nm-muted">Estado</h3>
            <Toggle
              checked={popup.enabled}
              onChange={(enabled) => update({ enabled })}
              label={popup.enabled ? "Activo" : "Pausado"}
              disabled={state.busy}
            />
            {note && <p className="text-xs text-nm-muted">{note}</p>}
          </section>

          <section className="space-y-4 rounded-soft-lg p-5 shadow-soft">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-nm-muted">Cuándo se muestra</h3>
            <SchedulePicker value={popup} onChange={update} disabled={state.busy} idPrefix="popup" />
            <FormField label="Cuánto tarda en aparecer" htmlFor="popup-delay">
              <Select
                id="popup-delay"
                value={String(popup.delaySeconds)}
                disabled={state.busy}
                options={delayOptions(popup.delaySeconds)}
                onChange={(event) => update({ delaySeconds: Number(event.target.value) })}
              />
            </FormField>
            <FormField label="Cada cuánto se le muestra a la misma persona" htmlFor="popup-frequency">
              <Select
                id="popup-frequency"
                value={popup.frequency}
                disabled={state.busy}
                options={FREQUENCY_OPTIONS}
                onChange={(event) => update({ frequency: event.target.value as PopupFrequency })}
              />
            </FormField>
          </section>

          <ImageField
            label="Logo (opcional)"
            hint="Viene cargado el de Mercado Pago. Si subís otro, mejor un PNG con fondo transparente."
            shape="logo"
            url={shownLogo}
            removable={shownLogo !== null}
            file={logoFile}
            isNew={logoPreview !== null}
            disabled={state.busy}
            onPick={(selected) => pick(selected, setLogoFile)}
            onRemove={() => {
              setLogoFile(null);
              update({ logoUrl: null });
            }}
          />

          <ImageField
            label="Foto de fondo (se muestra desenfocada)"
            hint="Si no subís una, se usa la foto del local (la de la pestaña Local). JPG, PNG o WebP."
            shape="picture"
            url={shownImage}
            removable={ownImage !== null}
            file={imageFile}
            isNew={imagePreview !== null}
            disabled={state.busy}
            onPick={(selected) => pick(selected, setImageFile)}
            onRemove={() => {
              setImageFile(null);
              update({ imageUrl: null });
            }}
          />
        </div>
      </div>

      <SaveBar dirty={dirty} busy={state.busy} onSave={publish} onRestore={isDefault ? undefined : restore}>
        <Button type="button" variant="raised" size="lg" onClick={() => setPreviewLanguage("es")} disabled={state.busy} leading={<Eye size={17} aria-hidden="true" />}>
          Vista previa
        </Button>
        <Button type="button" variant="ghost" size="lg" onClick={() => setPreviewLanguage("en")} disabled={state.busy}>
          Preview in English
        </Button>
      </SaveBar>

      {previewLanguage && (
        <PromoPopupCard
          preview
          popup={{ ...popup, imageUrl: shownImage, logoUrl: shownLogo }}
          language={previewLanguage}
          closeLabel={previewLanguage === "en" ? "Close" : "Cerrar"}
          dismissLabel={previewLanguage === "en" ? "Not now" : "Ahora no"}
          onClose={() => setPreviewLanguage(null)}
        />
      )}
    </div>
  );
}

function delayOptions(current: number) {
  const seconds = [0, 2, 5, 10, 20];
  if (!seconds.includes(current)) seconds.push(current);
  return seconds
    .sort((a, b) => a - b)
    .map((value) => ({ value: String(value), label: value === 0 ? "Al instante" : `${value} segundos` }));
}

function TextBlock({
  label,
  value,
  onChange,
  disabled,
  idPrefix,
}: {
  label: string;
  value: PopupText;
  onChange: (next: PopupText) => void;
  disabled: boolean;
  idPrefix: string;
}) {
  return (
    <section className="space-y-4 rounded-soft-lg p-5 shadow-soft sm:p-6">
      <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-nm-muted">{label}</h3>
      <FormField label="Etiqueta" htmlFor={`${idPrefix}-eyebrow`} hint="Frase corta arriba del título, por ejemplo los días de la promo. Opcional.">
        <Input
          id={`${idPrefix}-eyebrow`}
          value={value.eyebrow}
          maxLength={POPUP_LIMITS.eyebrow}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, eyebrow: event.target.value })}
        />
      </FormField>
      <FormField label="Título" htmlFor={`${idPrefix}-title`}>
        <Input
          id={`${idPrefix}-title`}
          value={value.title}
          maxLength={POPUP_LIMITS.title}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, title: event.target.value })}
        />
      </FormField>
      <FormField label="Texto" htmlFor={`${idPrefix}-body`} hint={`${value.body.length} / ${POPUP_LIMITS.body} caracteres`}>
        <Textarea
          id={`${idPrefix}-body`}
          value={value.body}
          maxLength={POPUP_LIMITS.body}
          rows={3}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, body: event.target.value })}
        />
      </FormField>
      <FormField label="Texto del botón" htmlFor={`${idPrefix}-cta`} hint="Si lo dejás vacío, el pop-up no lleva botón.">
        <Input
          id={`${idPrefix}-cta`}
          value={value.cta}
          maxLength={POPUP_LIMITS.cta}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, cta: event.target.value })}
        />
      </FormField>
    </section>
  );
}
