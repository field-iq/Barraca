"use client";

import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { pickText, useLanguage } from "@/lib/i18n/LanguageContext";
import { badgeAppliesTo, type BadgePromo, type BadgeTone } from "@/lib/promotionsShared";
import { useScheduled, usePromotions } from "./PromotionsProvider";

const NO_BADGES: BadgePromo[] = [];

export const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
  accent: "bg-nm-accent text-nm-accent-fg",
  red: "bg-red-600 text-white",
  green: "bg-emerald-600 text-white",
  dark: "bg-neutral-900 text-white",
};

/** One stamp. Spans only, so it can sit inside a link. */
export function BadgeChip({ badge, language, className }: { badge: BadgePromo; language: "es" | "en"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-block rounded-pill px-3 py-1 text-xs font-bold uppercase tracking-wide shadow-soft-xs",
        BADGE_TONE_CLASSES[badge.tone],
        className,
      )}
    >
      {pickText(language, badge.es.text, badge.en.text)}
    </span>
  );
}

/**
 * The stamps that apply to this product today. "overlay" floats them over the top-right corner of a picture
 * (the top-left one holds the automatic cash discount); "inline" lists them in the flow of the page.
 */
export function ProductBadges({
  product,
  variant,
  className,
}: {
  product: { id: string; categoryId: string };
  variant: "overlay" | "inline";
  className?: string;
}) {
  const { language } = useLanguage();
  const { promotions } = usePromotions();
  const active = useScheduled(promotions?.badges ?? NO_BADGES);
  const mine = useMemo(() => active.filter((badge) => badgeAppliesTo(badge, product)), [active, product]);

  if (mine.length === 0) return null;
  return (
    <span
      className={cn(
        variant === "overlay"
          ? "pointer-events-none absolute right-3 top-3 z-10 flex flex-col items-end gap-1.5"
          : "flex flex-wrap gap-2",
        className,
      )}
    >
      {mine.map((badge) => (
        <BadgeChip key={badge.id} badge={badge} language={language} />
      ))}
    </span>
  );
}
