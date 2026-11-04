"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/feedback/alert";
import type { PromotionsSettings } from "@/lib/promotionsShared";
import { putPromotions, restorePromotionSection, useSaveState } from "./adminShared";

export type ListSectionKey = "announcements" | "banners" | "notices" | "badges";

/** Draft, dirty flag, save and restore for a section that is a list of items. */
export function useListSection<K extends ListSectionKey>({
  section,
  saved,
  defaults,
  onSaved,
  onDirtyChange,
  extraDirty = false,
}: {
  section: K;
  saved: PromotionsSettings[K];
  defaults: PromotionsSettings[K];
  onSaved: (settings: PromotionsSettings) => void;
  onDirtyChange: (dirty: boolean) => void;
  /** True while something outside the items is waiting to be saved, such as a picture picked but not uploaded. */
  extraDirty?: boolean;
}) {
  type Items = PromotionsSettings[K];
  const [items, setItems] = useState<Items>(saved);
  const state = useSaveState();

  const dirty = extraDirty || JSON.stringify(items) !== JSON.stringify(saved);
  const isDefault = JSON.stringify(saved) === JSON.stringify(defaults);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  /** `prepare` can change the items first, for example by uploading pictures. */
  async function publish(options: { prepare?: (items: Items) => Promise<Items>; after?: () => void; message: string }) {
    state.start();
    try {
      const ready = options.prepare ? await options.prepare(items) : items;
      const settings = await putPromotions({ [section]: ready });
      setItems(settings[section]);
      options.after?.();
      onSaved(settings);
      state.succeed(options.message);
    } catch (error) {
      state.fail(error instanceof Error ? error.message : "No se pudo guardar.");
    }
  }

  async function restore(options: { confirm: string; message: string; after?: () => void }) {
    if (!window.confirm(options.confirm)) return;
    state.start();
    try {
      const settings = await restorePromotionSection(section);
      setItems(settings[section]);
      options.after?.();
      onSaved(settings);
      state.succeed(options.message);
    } catch (error) {
      state.fail(error instanceof Error ? error.message : "No se pudo restaurar.");
    }
  }

  const alert = state.message ? <Alert tone={state.status === "success" ? "success" : "warning"} title={state.message} /> : null;

  return { items, setItems, state, dirty, isDefault, publish, restore, alert };
}

export function SectionHeader({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-heading text-2xl text-nm-text sm:text-3xl">{title}</h2>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-nm-muted">{children}</p>
    </div>
  );
}
