"use client";

import { RotateCcw, Save, Trash2, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/cn";
import {
  isScheduledNow,
  type PromoSchedule,
  type PromotionSection,
  type PromotionsSettings,
} from "@/lib/promotionsShared";

export type Status = "idle" | "working" | "success" | "error";

// Monday first, the way the week is read in Argentina. Values match Date#getDay (0 = Sunday).
const WEEKDAY_CHIPS = [
  { value: 1, label: "Lun" },
  { value: 2, label: "Mar" },
  { value: 3, label: "Mié" },
  { value: 4, label: "Jue" },
  { value: 5, label: "Vie" },
  { value: 6, label: "Sáb" },
  { value: 0, label: "Dom" },
];

// ─── Saving ──────────────────────────────────────────────────────────────────

/** Status line of a section: what is happening and the last message to show. */
export function useSaveState() {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  return {
    status,
    message,
    busy: status === "working",
    start() {
      setStatus("working");
      setMessage("");
    },
    succeed(text: string) {
      setStatus("success");
      setMessage(text);
    },
    fail(text: string) {
      setStatus("error");
      setMessage(text);
    },
    clear() {
      setStatus("idle");
      setMessage("");
    },
  };
}

/** Saves some sections. Only the ones in `body` change; the others stay as they are. */
export async function putPromotions(body: Partial<Record<PromotionSection, unknown>>): Promise<PromotionsSettings> {
  const response = await fetch("/api/admin/promotions", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "No se pudo guardar.");
  return data;
}

export async function restorePromotionSection(section: PromotionSection): Promise<PromotionsSettings> {
  const response = await fetch(`/api/admin/promotions?section=${section}`, { method: "DELETE" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "No se pudo restaurar.");
  return data;
}

// ─── Pictures ────────────────────────────────────────────────────────────────

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SOURCE_BYTES = 30 * 1024 * 1024;

/** The file when it can be used; otherwise the reason it can't. */
export function checkImageFile(file: File): { error: string } | { file: File } {
  if (!ACCEPTED.includes(file.type)) {
    return { error: "Usá una imagen JPG, PNG o WebP. Las fotos HEIC de iPhone hay que exportarlas a JPG primero." };
  }
  if (file.size > MAX_SOURCE_BYTES) return { error: "La imagen pesa más de 30 MB. Elegí una más liviana." };
  return { file };
}

/** Scales the image down to at most `maxSide` px and re-encodes it, honouring phone rotation. */
export async function resizeImage(file: File, maxSide: number, type: "image/jpeg" | "image/png"): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("No se pudo leer la imagen. Probá con otra en formato JPG, PNG o WebP.");
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  if (!blob) throw new Error("No se pudo preparar la imagen para subirla.");
  return blob;
}

/** Uploads to Vercel Blob (production) or to public/uploads (local development) and returns the address. */
export async function uploadPromoImage(blob: Blob, name: string, cloudStorageConfigured: boolean): Promise<string> {
  if (cloudStorageConfigured) {
    const result = await upload(`promo/${name}`, blob, {
      access: "public",
      handleUploadUrl: "/api/admin/promotions/upload",
      contentType: blob.type,
    });
    return result.url;
  }
  const form = new FormData();
  form.append("file", new File([blob], name, { type: blob.type }));
  const response = await fetch("/api/admin/promotions/upload", { method: "POST", body: form });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "No se pudo subir la imagen.");
  return data.url as string;
}

/** Object URL for a chosen file, released when the file changes or the form goes away. */
export function useObjectUrl(file: File | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return setUrl(null);
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}

export function ImageField({
  label,
  hint,
  shape,
  url,
  file,
  isNew,
  removable,
  disabled,
  onPick,
  onRemove,
}: {
  label: string;
  hint: string;
  shape: "picture" | "logo";
  url: string | null;
  file: File | null;
  isNew: boolean;
  /** False while the preview is only a stand-in, so there is nothing of its own to remove. */
  removable: boolean;
  disabled: boolean;
  onPick: (file: File | undefined) => void;
  onRemove: () => void;
}) {
  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-nm-muted">{label}</h3>
      {url && (
        <div className="rounded-soft-lg p-3 shadow-soft">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={url}
            src={url}
            alt={isNew ? "Vista previa del archivo nuevo" : "Archivo actual"}
            className={cn(
              "w-full rounded-soft shadow-soft-inset",
              shape === "picture" ? "aspect-[2/1] object-cover" : "h-24 bg-white object-contain p-3",
            )}
          />
        </div>
      )}
      {isNew && <p className="text-xs text-nm-muted">Todavía no está publicado.</p>}
      <label className="nm-transition flex cursor-pointer flex-col items-center justify-center gap-2 rounded-soft-lg p-6 text-center shadow-soft-inset hover:shadow-soft-inset-sm">
        <Upload size={22} className="text-nm-accent" aria-hidden="true" />
        <span className="text-sm font-medium text-nm-text">{file ? file.name : url ? "Elegir otro archivo" : "Elegir un archivo"}</span>
        <span className="text-xs text-nm-muted">{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : hint}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={disabled}
          onChange={(event) => {
            onPick(event.target.files?.[0]);
            event.target.value = ""; // lets the same file be picked again after removing it
          }}
        />
      </label>
      {removable && (
        <Button type="button" variant="ghost" size="sm" onClick={onRemove} disabled={disabled} leading={<Trash2 size={15} aria-hidden="true" />}>
          Quitar
        </Button>
      )}
    </section>
  );
}

// ─── Days and dates ──────────────────────────────────────────────────────────

/** Today's clock for the admin's "se muestra hoy" notes; set after mount so server and browser never disagree. */
export function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  return now;
}

/** One line saying whether this promotion would show today. */
export function scheduleNote(item: PromoSchedule, now: Date | null): string | null {
  if (!now) return null;
  if (!item.enabled) return "Está pausado: no se muestra en el sitio.";
  return isScheduledNow(item, now)
    ? "Con estos datos, hoy se muestra."
    : "Con estos datos, hoy no se muestra (por el día de la semana o las fechas).";
}

/** Weekdays and dates: the same controls for every kind of promotion. */
export function SchedulePicker({
  value,
  onChange,
  disabled,
  idPrefix,
}: {
  value: PromoSchedule;
  onChange: (patch: Partial<PromoSchedule>) => void;
  disabled: boolean;
  idPrefix: string;
}) {
  function toggleDay(day: number) {
    const next = value.weekdays.includes(day) ? value.weekdays.filter((d) => d !== day) : [...value.weekdays, day];
    onChange({ weekdays: next.sort((a, b) => a - b) });
  }

  return (
    <div className="space-y-4">
      <FormField label="Días de la semana" hint="Si no elegís ninguno, se muestra todos los días.">
        <div className="flex flex-wrap gap-2">
          {WEEKDAY_CHIPS.map(({ value: day, label }) => {
            const on = value.weekdays.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                disabled={disabled}
                onClick={() => toggleDay(day)}
                className={cn(
                  "nm-transition h-10 min-w-12 rounded-pill px-3 text-sm font-semibold disabled:opacity-50",
                  on ? "text-nm-accent shadow-soft-inset-sm" : "text-nm-muted shadow-soft-sm hover:text-nm-text",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Desde" htmlFor={`${idPrefix}-from`}>
          <Input
            id={`${idPrefix}-from`}
            type="date"
            value={value.startsAt ?? ""}
            disabled={disabled}
            onChange={(event) => onChange({ startsAt: event.target.value || null })}
          />
        </FormField>
        <FormField label="Hasta" htmlFor={`${idPrefix}-to`}>
          <Input
            id={`${idPrefix}-to`}
            type="date"
            value={value.endsAt ?? ""}
            disabled={disabled}
            onChange={(event) => onChange({ endsAt: event.target.value || null })}
          />
        </FormField>
      </div>
      <p className="-mt-2 px-1 text-xs text-nm-muted">Las fechas son opcionales y se cuentan con la hora de Argentina.</p>
    </div>
  );
}

// ─── Save bar ────────────────────────────────────────────────────────────────

export function SaveBar({
  dirty,
  busy,
  onSave,
  onRestore,
  restoreLabel = "Volver al original",
  children,
}: {
  dirty: boolean;
  busy: boolean;
  onSave: () => void;
  /** Omit when the section already is what ships with the site. */
  onRestore?: () => void;
  restoreLabel?: string;
  /** Extra buttons, such as a preview. */
  children?: React.ReactNode;
}) {
  return (
    // Stays at the bottom of the screen: on long lists the save button used to be far below, easy to miss.
    <div className="sticky bottom-4 z-30 flex flex-wrap items-center gap-3 rounded-soft-lg bg-nm-bg/95 p-3 shadow-soft-lg backdrop-blur">
      <Button
        type="button"
        variant="accent"
        size="lg"
        onClick={onSave}
        disabled={!dirty || busy}
        loading={busy}
        leading={<Save size={17} aria-hidden="true" />}
      >
        {busy ? "Guardando..." : "Guardar y publicar"}
      </Button>
      {children}
      {onRestore && (
        <Button type="button" variant="raised" size="lg" onClick={onRestore} disabled={busy} leading={<RotateCcw size={15} aria-hidden="true" />}>
          {restoreLabel}
        </Button>
      )}
      {dirty && !busy && (
        <p className="basis-full text-sm font-medium text-nm-accent sm:ml-2 sm:basis-auto" role="status">
          Tenés cambios sin guardar: no se ven en el sitio hasta que toques “Guardar y publicar”.
        </p>
      )}
    </div>
  );
}
