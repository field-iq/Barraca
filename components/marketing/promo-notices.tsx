"use client";

import { Banknote, CalendarDays, CreditCard, Gift, Tag, Truck, type LucideIcon } from "lucide-react";
import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { pickText, useLanguage } from "@/lib/i18n/LanguageContext";
import type { NoticeIcon, NoticePromo } from "@/lib/promotionsShared";
import { useScheduled, usePromotions } from "./PromotionsProvider";

export const NOTICE_ICON_COMPONENTS: Record<NoticeIcon, LucideIcon> = {
  card: CreditCard,
  cash: Banknote,
  truck: Truck,
  tag: Tag,
  calendar: CalendarDays,
  gift: Gift,
};

const NO_NOTICES: NoticePromo[] = [];

/** One notice line: an icon in a round chip and a short sentence. */
export function PromoNoticeRow({ notice, language }: { notice: NoticePromo; language: "es" | "en" }) {
  const Icon = NOTICE_ICON_COMPONENTS[notice.icon];
  return (
    <div className="flex items-center gap-3 rounded-soft bg-nm-accent-soft p-3 text-nm-text">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-nm-accent text-nm-accent-fg shadow-soft-xs">
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <span className="min-w-0 text-sm font-semibold leading-5">{pickText(language, notice.es.text, notice.en.text)}</span>
    </div>
  );
}

/** The notices that apply today in this place (the product page or the cart). */
export function PromoNotices({ place, className }: { place: "product" | "cart"; className?: string }) {
  const { language } = useLanguage();
  const { promotions } = usePromotions();
  const active = useScheduled(promotions?.notices ?? NO_NOTICES);
  const here = useMemo(() => active.filter((notice) => notice.where === "both" || notice.where === place), [active, place]);

  if (here.length === 0) return null;
  return (
    <div className={cn("space-y-2", className)}>
      {here.map((notice) => (
        <PromoNoticeRow key={notice.id} notice={notice} language={language} />
      ))}
    </div>
  );
}
