"use client";

import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Toggle } from "@/components/ui/toggle";
import type { Language } from "@/lib/i18n/translations";
import { MAX_ITEMS, type PromoSchedule } from "@/lib/promotionsShared";
import { SchedulePicker, scheduleNote, useNow } from "./adminShared";
import { PreviewButton, PreviewModal } from "./preview";

/** A new, empty item gets an id nobody else has. */
export function newId(): string {
  return crypto.randomUUID().slice(0, 8);
}

/**
 * The editor every list-type promotion shares: add, reorder, remove, switch on or off, and the same
 * weekdays-and-dates controls. Each type only supplies its own fields.
 */
export function ListEditor<T extends PromoSchedule & { id: string }>({
  items,
  onChange,
  createItem,
  addLabel,
  emptyText,
  itemTitle,
  renderFields,
  renderPreview,
  disabled,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  createItem: () => T;
  addLabel: string;
  emptyText: string;
  /** Short name shown in the card's header. */
  itemTitle: (item: T, index: number) => string;
  renderFields: (item: T, update: (patch: Partial<T>) => void) => React.ReactNode;
  /** What the preview shows for an item, in the chosen language. Built from the values being edited, saved or not. */
  renderPreview: (item: T, language: Language) => React.ReactNode;
  disabled: boolean;
}) {
  const now = useNow();
  const [previewId, setPreviewId] = useState<string | null>(null);
  const previewIndex = items.findIndex((item) => item.id === previewId);

  const update = (id: string, patch: Partial<T>) =>
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function remove(item: T, index: number) {
    if (!window.confirm(`¿Eliminar "${itemTitle(item, index)}"? Se pierde al guardar.`)) return;
    onChange(items.filter((other) => other.id !== item.id));
  }

  return (
    <div className="space-y-6">
      {items.length === 0 && (
        <p className="rounded-soft-lg p-6 text-center text-sm text-nm-muted shadow-soft-inset">{emptyText}</p>
      )}

      {items.map((item, index) => {
        const note = scheduleNote(item, now);
        return (
          <article key={item.id} className="space-y-5 rounded-soft-lg p-5 shadow-soft sm:p-6">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-4">
                <Toggle
                  checked={item.enabled}
                  onChange={(enabled) => update(item.id, { enabled } as Partial<T>)}
                  label={item.enabled ? "Activo" : "Pausado"}
                  disabled={disabled}
                />
                <h3 className="min-w-0 truncate font-heading text-lg text-nm-text">{itemTitle(item, index)}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PreviewButton onClick={() => setPreviewId(item.id)} />
                <IconButton size="sm" label="Subir" disabled={disabled || index === 0} onClick={() => move(index, -1)}>
                  <ChevronUp className="size-4" aria-hidden="true" />
                </IconButton>
                <IconButton size="sm" label="Bajar" disabled={disabled || index === items.length - 1} onClick={() => move(index, 1)}>
                  <ChevronDown className="size-4" aria-hidden="true" />
                </IconButton>
                <IconButton size="sm" label="Eliminar" disabled={disabled} onClick={() => remove(item, index)}>
                  <Trash2 className="size-4 text-nm-danger" aria-hidden="true" />
                </IconButton>
              </div>
            </header>
            {note && <p className="-mt-2 text-xs text-nm-muted">{note}</p>}

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
              <div className="min-w-0 space-y-4">{renderFields(item, (patch) => update(item.id, patch))}</div>
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-nm-muted">Cuándo se muestra</h4>
                <SchedulePicker
                  value={item}
                  onChange={(patch) => update(item.id, patch as Partial<T>)}
                  disabled={disabled}
                  idPrefix={`item-${item.id}`}
                />
              </div>
            </div>
          </article>
        );
      })}

      <Button
        type="button"
        variant="raised"
        onClick={() => onChange([...items, createItem()])}
        disabled={disabled || items.length >= MAX_ITEMS}
        leading={<Plus size={16} aria-hidden="true" />}
      >
        {items.length >= MAX_ITEMS ? `Máximo ${MAX_ITEMS}` : addLabel}
      </Button>

      {previewIndex >= 0 && (
        <PreviewModal title={`Vista previa: ${itemTitle(items[previewIndex], previewIndex)}`} onClose={() => setPreviewId(null)}>
          {(language) => renderPreview(items[previewIndex], language)}
        </PreviewModal>
      )}
    </div>
  );
}
