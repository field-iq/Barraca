"use client";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  ANNOUNCEMENT_LIMITS,
  type AnnouncementPromo,
  type AnnouncementText,
  type PromotionsSettings,
} from "@/lib/promotionsShared";
import { SaveBar } from "./adminShared";
import { AnnouncementPreview } from "./preview";
import { ListEditor, newId } from "./ListEditor";
import { SectionHeader, useListSection } from "./useListSection";

const createAnnouncement = (): AnnouncementPromo => ({
  id: newId(),
  enabled: true,
  weekdays: [],
  startsAt: null,
  endsAt: null,
  href: "",
  es: { text: "", cta: "" },
  en: { text: "", cta: "" },
});

export function AnnouncementsSection({
  saved,
  defaults,
  onSaved,
  onDirtyChange,
}: {
  saved: AnnouncementPromo[];
  defaults: AnnouncementPromo[];
  onSaved: (settings: PromotionsSettings) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const section = useListSection({ section: "announcements", saved, defaults, onSaved, onDirtyChange });
  const { state } = section;

  return (
    <div className="space-y-6">
      <SectionHeader title="Barra de anuncios">
        Son los mensajes cortos que rotan en la franja de arriba de la página de inicio. Cada uno se puede pausar,
        cambiar y limitar a ciertos días o fechas. Si no queda ninguno activo, la franja no se muestra.
      </SectionHeader>

      {section.alert}

      <ListEditor
        items={section.items}
        onChange={section.setItems}
        createItem={createAnnouncement}
        addLabel="Agregar mensaje"
        emptyText="No hay mensajes: la barra de arriba no se muestra. Agregá uno."
        itemTitle={(item, index) => item.es.text || `Mensaje ${index + 1}`}
        disabled={state.busy}
        renderPreview={(item, language) => <AnnouncementPreview item={item} language={language} />}
        renderFields={(item, update) => (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <TextFields label="Español" idPrefix={`${item.id}-es`} value={item.es} onChange={(es) => update({ es })} disabled={state.busy} />
              <TextFields label="English" idPrefix={`${item.id}-en`} value={item.en} onChange={(en) => update({ en })} disabled={state.busy} />
            </div>
            <FormField
              label="Link"
              htmlFor={`${item.id}-href`}
              hint="Una página del sitio (por ejemplo /catalogo) o un link que empiece con https://. Solo se usa si escribís el texto del link."
            >
              <Input
                id={`${item.id}-href`}
                value={item.href}
                placeholder="/catalogo"
                disabled={state.busy}
                onChange={(event) => update({ href: event.target.value })}
              />
            </FormField>
            <div>
              <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-nm-muted">Así se ve arriba</p>
              <div className="rounded-pill bg-nm-accent px-5 py-3 text-center text-sm font-medium text-nm-accent-fg">
                {item.es.text || "…"}
                {item.es.cta && item.href && <span className="ml-3 font-semibold underline underline-offset-4">{item.es.cta}</span>}
              </div>
            </div>
          </>
        )}
      />

      <SaveBar
        dirty={section.dirty}
        busy={state.busy}
        onSave={() => section.publish({ message: "Cambios publicados. La barra puede tardar hasta un minuto en actualizarse en el sitio." })}
        onRestore={
          section.isDefault
            ? undefined
            : () =>
                section.restore({
                  confirm: "¿Volver a los tres mensajes originales de la barra? Se pierden los cambios que hiciste.",
                  message: "Se restauraron los mensajes originales.",
                })
        }
      />
    </div>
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
  value: AnnouncementText;
  onChange: (next: AnnouncementText) => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-nm-muted">{label}</p>
      <FormField label="Mensaje" htmlFor={`${idPrefix}-text`} hint={`${value.text.length} / ${ANNOUNCEMENT_LIMITS.text}`}>
        <Input
          id={`${idPrefix}-text`}
          value={value.text}
          maxLength={ANNOUNCEMENT_LIMITS.text}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, text: event.target.value })}
        />
      </FormField>
      <FormField label="Texto del link" htmlFor={`${idPrefix}-cta`} hint="Por ejemplo “Ver catálogo”. Opcional.">
        <Input
          id={`${idPrefix}-cta`}
          value={value.cta}
          maxLength={ANNOUNCEMENT_LIMITS.cta}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, cta: event.target.value })}
        />
      </FormField>
    </div>
  );
}
