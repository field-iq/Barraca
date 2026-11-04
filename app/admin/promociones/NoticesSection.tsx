"use client";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PromoNoticeRow, NOTICE_ICON_COMPONENTS } from "@/components/marketing/promo-notices";
import { cn } from "@/lib/cn";
import {
  NOTICE_ICONS,
  NOTICE_LIMITS,
  NOTICE_PLACES,
  type NoticePlace,
  type NoticePromo,
  type PromotionsSettings,
} from "@/lib/promotionsShared";
import { SaveBar } from "./adminShared";
import { NoticePreview } from "./preview";
import { ListEditor, newId } from "./ListEditor";
import { SectionHeader, useListSection } from "./useListSection";

const createNotice = (): NoticePromo => ({
  id: newId(),
  enabled: true,
  icon: "tag",
  where: "both",
  weekdays: [],
  startsAt: null,
  endsAt: null,
  es: { text: "" },
  en: { text: "" },
});

export function NoticesSection({
  saved,
  defaults,
  onSaved,
  onDirtyChange,
}: {
  saved: NoticePromo[];
  defaults: NoticePromo[];
  onSaved: (settings: PromotionsSettings) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const section = useListSection({ section: "notices", saved, defaults, onSaved, onDirtyChange });
  const { state } = section;

  return (
    <div className="space-y-6">
      <SectionHeader title="Avisos en productos y carrito">
        Son líneas cortas con un ícono que aparecen junto al precio de un producto y en el carrito, justo cuando
        alguien decide comprar. Por ejemplo, las cuotas sin interés de los miércoles y sábados.
      </SectionHeader>

      {section.alert}

      <ListEditor
        items={section.items}
        onChange={section.setItems}
        createItem={createNotice}
        addLabel="Agregar aviso"
        emptyText="Todavía no hay avisos. Agregá uno para mostrarlo junto al precio."
        itemTitle={(item, index) => item.es.text || `Aviso ${index + 1}`}
        disabled={state.busy}
        renderPreview={(item, language) => <NoticePreview notice={item} language={language} />}
        renderFields={(item, update) => (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Texto en español" htmlFor={`${item.id}-es`} hint={`${item.es.text.length} / ${NOTICE_LIMITS.text}`}>
                <Input
                  id={`${item.id}-es`}
                  value={item.es.text}
                  maxLength={NOTICE_LIMITS.text}
                  disabled={state.busy}
                  onChange={(event) => update({ es: { text: event.target.value } })}
                />
              </FormField>
              <FormField label="Text in English" htmlFor={`${item.id}-en`} hint={`${item.en.text.length} / ${NOTICE_LIMITS.text}`}>
                <Input
                  id={`${item.id}-en`}
                  value={item.en.text}
                  maxLength={NOTICE_LIMITS.text}
                  disabled={state.busy}
                  onChange={(event) => update({ en: { text: event.target.value } })}
                />
              </FormField>
            </div>

            <FormField label="Ícono">
              <div className="flex flex-wrap gap-2">
                {NOTICE_ICONS.map(({ value, label }) => {
                  const Icon = NOTICE_ICON_COMPONENTS[value];
                  const on = item.icon === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={on}
                      aria-label={label}
                      title={label}
                      disabled={state.busy}
                      onClick={() => update({ icon: value })}
                      className={cn(
                        "nm-transition grid size-11 place-items-center rounded-full disabled:opacity-50",
                        on ? "text-nm-accent shadow-soft-inset-sm" : "text-nm-muted shadow-soft-sm hover:text-nm-text",
                      )}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </FormField>

            <FormField label="Dónde se muestra" htmlFor={`${item.id}-where`}>
              <Select
                id={`${item.id}-where`}
                value={item.where}
                disabled={state.busy}
                options={NOTICE_PLACES.map(({ value, label }) => ({ value, label }))}
                onChange={(event) => update({ where: event.target.value as NoticePlace })}
              />
            </FormField>

            <div>
              <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-nm-muted">Vista previa</p>
              {item.es.text ? (
                <PromoNoticeRow notice={item} language="es" />
              ) : (
                <p className="rounded-soft p-4 text-sm text-nm-muted shadow-soft-inset">Escribí el texto para ver el aviso.</p>
              )}
            </div>
          </>
        )}
      />

      <SaveBar
        dirty={section.dirty}
        busy={state.busy}
        onSave={() => section.publish({ message: "Cambios publicados. Los avisos pueden tardar hasta un minuto en actualizarse en el sitio." })}
        onRestore={
          section.isDefault
            ? undefined
            : () =>
                section.restore({
                  confirm: "¿Volver al aviso original de ejemplo? Se pierden los avisos que cargaste.",
                  message: "Se restauró el aviso original (desactivado).",
                })
        }
      />
    </div>
  );
}
