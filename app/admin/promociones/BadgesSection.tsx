"use client";

import { Check } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { BADGE_TONE_CLASSES, BadgeChip } from "@/components/marketing/product-badges";
import { cn } from "@/lib/cn";
import {
  BADGE_LIMITS,
  BADGE_SCOPES,
  BADGE_TONES,
  badgeAppliesTo,
  type BadgePromo,
  type BadgeScope,
  type PromotionsSettings,
} from "@/lib/promotionsShared";
import { SaveBar } from "./adminShared";
import { BadgePreview, type PreviewProduct } from "./preview";
import { ListEditor, newId } from "./ListEditor";
import { SectionHeader, useListSection } from "./useListSection";

export interface CatalogChoice {
  categories: { id: string; name: string }[];
  products: PreviewProduct[];
}

const createBadge = (): BadgePromo => ({
  id: newId(),
  enabled: true,
  tone: "accent",
  scope: "all",
  categoryIds: [],
  productIds: [],
  weekdays: [],
  startsAt: null,
  endsAt: null,
  es: { text: "" },
  en: { text: "" },
});

const toggleId = (ids: string[], id: string) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]);

export function BadgesSection({
  saved,
  defaults,
  catalog,
  onSaved,
  onDirtyChange,
}: {
  saved: BadgePromo[];
  defaults: BadgePromo[];
  catalog: CatalogChoice;
  onSaved: (settings: PromotionsSettings) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const section = useListSection({ section: "badges", saved, defaults, onSaved, onDirtyChange });
  const { state } = section;
  const categoryName = new Map(catalog.categories.map((category) => [category.id, category.name]));

  /** Which products the stamp reaches, so it is clear where to look for it. */
  function reach(badge: BadgePromo) {
    const matching = catalog.products.filter((product) => badgeAppliesTo(badge, product));
    return {
      count: matching.length,
      total: catalog.products.length,
      names: matching.slice(0, 4).map((product) => product.name),
      sample: matching.find((product) => product.image) ?? catalog.products.find((product) => product.image) ?? null,
    };
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Sellos en los productos">
        Son etiquetas chicas, como “Oferta”, “Nuevo” o “Última unidad”, que aparecen sobre la foto de los productos.
        Podés ponerlas en todos, en algunas categorías o en productos puntuales. Los sellos no cambian ningún precio.
      </SectionHeader>

      {section.alert}

      <ListEditor
        items={section.items}
        onChange={section.setItems}
        createItem={createBadge}
        addLabel="Agregar sello"
        emptyText="Todavía no hay sellos. Agregá uno para destacar productos."
        itemTitle={(item, index) => item.es.text || `Sello ${index + 1}`}
        disabled={state.busy}
        renderPreview={(item, language) => {
          const { sample, ...numbers } = reach(item);
          return <BadgePreview badge={item} language={language} product={sample} reach={numbers} />;
        }}
        renderFields={(item, update) => (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Texto en español" htmlFor={`${item.id}-es`} hint={`${item.es.text.length} / ${BADGE_LIMITS.text}`}>
                <Input
                  id={`${item.id}-es`}
                  value={item.es.text}
                  maxLength={BADGE_LIMITS.text}
                  placeholder="Oferta"
                  disabled={state.busy}
                  onChange={(event) => update({ es: { text: event.target.value } })}
                />
              </FormField>
              <FormField label="Text in English" htmlFor={`${item.id}-en`} hint={`${item.en.text.length} / ${BADGE_LIMITS.text}`}>
                <Input
                  id={`${item.id}-en`}
                  value={item.en.text}
                  maxLength={BADGE_LIMITS.text}
                  placeholder="Sale"
                  disabled={state.busy}
                  onChange={(event) => update({ en: { text: event.target.value } })}
                />
              </FormField>
            </div>

            <FormField label="Color">
              <div className="flex flex-wrap gap-3">
                {BADGE_TONES.map(({ value, label }) => {
                  const on = item.tone === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={on}
                      aria-label={label}
                      title={label}
                      disabled={state.busy}
                      onClick={() => update({ tone: value })}
                      className={cn(
                        "nm-transition grid size-11 place-items-center rounded-full ring-offset-2 ring-offset-[rgb(var(--nm-bg))] disabled:opacity-50",
                        BADGE_TONE_CLASSES[value],
                        on ? "ring-2 ring-nm-accent" : "opacity-80 hover:opacity-100",
                      )}
                    >
                      {on && <Check className="size-5" strokeWidth={3} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </FormField>

            <FormField label="En qué productos" htmlFor={`${item.id}-scope`}>
              <Select
                id={`${item.id}-scope`}
                value={item.scope}
                disabled={state.busy}
                options={BADGE_SCOPES.map(({ value, label }) => ({ value, label }))}
                onChange={(event) => update({ scope: event.target.value as BadgeScope })}
              />
            </FormField>

            {item.scope === "categories" && (
              <ChoiceList empty="No hay categorías cargadas.">
                {catalog.categories.map((category) => (
                  <Checkbox
                    key={category.id}
                    checked={item.categoryIds.includes(category.id)}
                    onChange={() => update({ categoryIds: toggleId(item.categoryIds, category.id) })}
                    label={category.name}
                  />
                ))}
              </ChoiceList>
            )}

            {item.scope === "products" && (
              <ChoiceList empty="No hay productos cargados.">
                {catalog.products.map((product) => (
                  <Checkbox
                    key={product.id}
                    checked={item.productIds.includes(product.id)}
                    onChange={() => update({ productIds: toggleId(item.productIds, product.id) })}
                    label={product.name}
                    description={categoryName.get(product.categoryId)}
                  />
                ))}
              </ChoiceList>
            )}

            <p className="px-1 text-xs text-nm-muted">
              {reach(item).count === 0
                ? "Con esta configuración no le toca a ningún producto."
                : `Se verá en ${reach(item).count} de ${catalog.products.length} productos, en el catálogo y en la ficha. En el inicio solo salen los productos destacados.`}
            </p>

            <div>
              <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-nm-muted">Vista previa</p>
              {item.es.text ? (
                <div className="flex flex-wrap gap-3">
                  <BadgeChip badge={item} language="es" />
                  {item.en.text && <BadgeChip badge={item} language="en" />}
                </div>
              ) : (
                <p className="rounded-soft p-4 text-sm text-nm-muted shadow-soft-inset">Escribí el texto para ver el sello.</p>
              )}
            </div>
          </>
        )}
      />

      <SaveBar
        dirty={section.dirty}
        busy={state.busy}
        onSave={() => section.publish({ message: "Cambios publicados. Los sellos pueden tardar hasta un minuto en actualizarse en el sitio." })}
        onRestore={
          section.isDefault
            ? undefined
            : () =>
                section.restore({
                  confirm: "¿Quitar todos los sellos? Se pierden los que cargaste.",
                  message: "Se quitaron todos los sellos.",
                })
        }
        restoreLabel="Quitar todos"
      />
    </div>
  );
}

function ChoiceList({ children, empty }: { children: React.ReactNode[]; empty: string }) {
  return (
    <div className="max-h-60 space-y-3 overflow-y-auto rounded-soft p-4 shadow-soft-inset">
      {children.length > 0 ? children : <p className="text-sm text-nm-muted">{empty}</p>}
    </div>
  );
}
