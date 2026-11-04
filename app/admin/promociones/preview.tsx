"use client";

import { Eye, X } from "lucide-react";
import { useEffect, useState } from "react";
import { AnnouncementBar } from "@/components/marketing/announcement-bar";
import { BadgeChip } from "@/components/marketing/product-badges";
import { PromoBannerCard } from "@/components/marketing/promo-banner-card";
import { PromoNoticeRow } from "@/components/marketing/promo-notices";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { cn } from "@/lib/cn";
import type { Language } from "@/lib/i18n/translations";
import { pickText } from "@/lib/i18n/LanguageContext";
import {
  type AnnouncementPromo,
  type BadgePromo,
  type BannerPosition,
  type BannerPromo,
  type NoticePromo,
} from "@/lib/promotionsShared";

/**
 * Full-screen preview. It shows what the visitor would see, from the values being edited right now (saved or not),
 * and ignores the on/off switch and the weekday and date rules: it answers "how does it look", not "does it show today".
 */
export function PreviewModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: (language: Language) => React.ReactNode;
}) {
  const [language, setLanguage] = useState<Language>("es");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-3 backdrop-blur-[2px] sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-soft-lg bg-nm-bg shadow-soft-lg"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="truncate font-heading text-xl text-nm-text sm:text-2xl">{title}</h2>
            <p className="text-xs text-nm-muted">Así se vería en el sitio. La vista previa no tiene en cuenta si está activo ni los días y fechas.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex gap-1 rounded-pill p-1 shadow-soft-inset" role="group" aria-label="Idioma de la vista previa">
              {(["es", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={language === code}
                  onClick={() => setLanguage(code)}
                  className={cn(
                    "nm-transition h-9 rounded-pill px-4 text-sm font-semibold",
                    language === code ? "bg-nm-surface text-nm-accent shadow-soft-sm" : "text-nm-muted hover:text-nm-text",
                  )}
                >
                  {code === "es" ? "Español" : "English"}
                </button>
              ))}
            </div>
            <IconButton size="sm" label="Cerrar la vista previa" onClick={onClose} className="!rounded-full">
              <X className="size-4" aria-hidden="true" />
            </IconButton>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 sm:px-6">{children(language)}</div>
      </div>
    </div>
  );
}

export function PreviewButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <Button type="button" variant="raised" size="sm" onClick={onClick} disabled={disabled} leading={<Eye size={15} aria-hidden="true" />}>
      Vista previa
    </Button>
  );
}

// ─── Mockups of the pages ────────────────────────────────────────────────────

function Block({ label, className }: { label: string; className?: string }) {
  return (
    <div className={cn("grid place-items-center rounded-soft px-3 text-center text-xs font-medium text-nm-muted/80 shadow-soft-inset", className)}>
      {label}
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="space-y-4 rounded-soft-lg p-3 shadow-soft sm:p-4">{children}</div>;
}

function Caption({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-nm-muted">{children}</p>;
}

/** The bar on top of the home, with the message as the visitor would read it. */
export function AnnouncementPreview({ item, language }: { item: AnnouncementPromo; language: Language }) {
  const text = pickText(language, item.es.text, item.en.text);
  const cta = pickText(language, item.es.cta, item.en.cta);
  return (
    <div className="space-y-3">
      <Caption>Arriba de la página de inicio</Caption>
      <div className="overflow-hidden rounded-soft shadow-soft">
        <AnnouncementBar
          messages={[{ text: text || "…", href: item.href || undefined, cta: cta || undefined }]}
          dismissLabel="Cerrar"
          previousLabel="Anterior"
          nextLabel="Siguiente"
        />
        <div className="space-y-3 bg-nm-bg p-3">
          <Block label="Menú de la página" className="h-12" />
          <Block label="Video principal" className="h-40" />
        </div>
      </div>
    </div>
  );
}

const HOME_SECTIONS: { key: string; label: string; height: string; after?: BannerPosition }[] = [
  { key: "hero", label: "Video principal", height: "h-28" },
  { key: "benefits", label: "Hecho a mano · Madera maciza · A medida · Descuento en efectivo", height: "h-12", after: "top" },
  { key: "categories", label: "Comprá por categoría", height: "h-24", after: "categories" },
  { key: "how", label: "Cómo comprar", height: "h-16" },
  { key: "products", label: "Los más elegidos", height: "h-24", after: "products" },
  { key: "pay", label: "Pagos y entrega", height: "h-12" },
  { key: "custom", label: "¿No encontrás tu medida?", height: "h-16", after: "end" },
  { key: "reviews", label: "Opiniones", height: "h-12" },
];

/** The home page as grey blocks, with the banner dropped in the place it was assigned to. */
export function BannerPreview({ banner, language }: { banner: BannerPromo; language: Language }) {
  return (
    <div className="space-y-3">
      <Caption>Así queda en la página de inicio</Caption>
      <Frame>
        {HOME_SECTIONS.map((section) => (
          <div key={section.key} className="space-y-4">
            <Block label={section.label} className={section.height} />
            {section.after === banner.position &&
              (banner.es.title ? (
                <PromoBannerCard banner={banner} language={language} preview />
              ) : (
                <Block label="Escribí el título para ver el banner" className="h-24 text-nm-accent" />
              ))}
          </div>
        ))}
      </Frame>
    </div>
  );
}

function PriceBox({ children }: { children?: React.ReactNode }) {
  return (
    <div className="rounded-soft bg-nm-surface p-5 shadow-soft">
      <p className="font-heading text-lg text-nm-text">Precio y medidas</p>
      <div className="mt-3 border-t border-nm-line pt-3">
        <p className="text-xs font-medium uppercase text-nm-muted">Precio especial en efectivo</p>
        <p className="mt-1 font-heading text-3xl text-nm-text">$ 950.000</p>
        <div className="mt-4 space-y-2">{children}</div>
        <div className="mt-4 grid h-11 place-items-center rounded-pill bg-nm-accent text-sm font-semibold text-nm-accent-fg">Agregar al carrito</div>
      </div>
    </div>
  );
}

function CartFooter({ children }: { children?: React.ReactNode }) {
  return (
    <div className="rounded-soft bg-nm-surface p-5 shadow-soft">
      <div className="space-y-3">{children}</div>
      <div className="mt-4 flex items-baseline justify-between">
        <span className="text-sm text-nm-muted">Total en efectivo</span>
        <span className="font-heading text-2xl text-nm-text">$ 950.000</span>
      </div>
      <div className="mt-4 grid h-11 place-items-center rounded-pill bg-nm-accent text-sm font-semibold text-nm-accent-fg">Continuar pedido</div>
    </div>
  );
}

/** Where the notice shows: next to the price on the product page and above the totals in the cart. */
export function NoticePreview({ notice, language }: { notice: NoticePromo; language: Language }) {
  const row = notice.es.text ? (
    <PromoNoticeRow notice={notice} language={language} />
  ) : (
    <Block label="Escribí el texto para ver el aviso" className="h-14 text-nm-accent" />
  );
  const product = notice.where === "both" || notice.where === "product";
  const cart = notice.where === "both" || notice.where === "cart";
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {product && (
        <div>
          <Caption>En la página del producto</Caption>
          <PriceBox>{row}</PriceBox>
        </div>
      )}
      {cart && (
        <div>
          <Caption>En el carrito</Caption>
          <CartFooter>{row}</CartFooter>
        </div>
      )}
    </div>
  );
}

export interface PreviewProduct {
  id: string;
  name: string;
  categoryId: string;
  image: string | null;
}

/** A product card and a product page header, with the stamp where it lands, plus which products it reaches. */
export function BadgePreview({
  badge,
  language,
  product,
  reach,
}: {
  badge: BadgePromo;
  language: Language;
  product: PreviewProduct | null;
  reach: { count: number; total: number; names: string[] };
}) {
  const chip = badge.es.text ? <BadgeChip badge={badge} language={language} /> : null;
  return (
    <div className="space-y-5">
      <div className="rounded-soft p-4 text-sm leading-6 text-nm-text shadow-soft-inset">
        {reach.count === 0 ? (
          <>Con esta configuración <strong>no le toca a ningún producto</strong>, así que no se vería en el sitio.</>
        ) : (
          <>
            Se vería en <strong>{reach.count}</strong> de {reach.total} productos
            {reach.names.length > 0 && <>: {reach.names.join(", ")}{reach.count > reach.names.length ? "…" : ""}</>}.
          </>
        )}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <Caption>En la tarjeta del producto</Caption>
          <article className="mx-auto max-w-xs rounded-soft bg-nm-surface p-3 shadow-soft">
            <div className="relative aspect-[4/5] overflow-hidden rounded-soft-sm shadow-soft-inset">
              {product?.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.image} alt="" className="size-full object-cover" />
              )}
              <span className="absolute left-3 top-3 rounded-pill bg-nm-accent px-3 py-1 text-xs font-bold text-nm-accent-fg shadow-soft-xs">17% OFF</span>
              {chip && <span className="absolute right-3 top-3 z-10 flex flex-col items-end gap-1.5">{chip}</span>}
            </div>
            <p className="mt-4 px-1 font-heading text-xl text-nm-text">{product?.name ?? "Producto"}</p>
            <p className="px-1 pb-1 font-heading text-2xl text-nm-text">$ 950.000</p>
          </article>
        </div>
        <div>
          <Caption>En la página del producto</Caption>
          <div className="rounded-soft bg-nm-surface p-5 shadow-soft">
            <p className="text-xs uppercase tracking-[0.16em] text-nm-accent">Categoría</p>
            {chip && <div className="mt-3 flex flex-wrap gap-2">{chip}</div>}
            <p className="mt-3 font-heading text-3xl text-nm-text">{product?.name ?? "Producto"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
