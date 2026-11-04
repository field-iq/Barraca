"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, X } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { usePromotions } from "@/components/marketing/PromotionsProvider";
import { argentinaDay, isPopupScheduledNow, type PopupPromo } from "@/lib/promotionsShared";
import { pickText, useLanguage, withLocalePrefix } from "@/lib/i18n/LanguageContext";
import type { Language } from "@/lib/i18n/translations";

const SEEN_KEY = "promo-popup-seen";

/** The popup itself, with no rules attached: the site uses it once the schedule allows, the admin to preview it. */
export function PromoPopupCard({
  popup,
  language,
  closeLabel,
  dismissLabel,
  onClose,
  preview = false,
}: {
  popup: PopupPromo;
  language: Language;
  closeLabel: string;
  dismissLabel: string;
  onClose: () => void;
  /** The admin preview: the button looks the same but doesn't leave the page. */
  preview?: boolean;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const text = {
    eyebrow: pickText(language, popup.es.eyebrow, popup.en.eyebrow),
    title: pickText(language, popup.es.title, popup.en.title),
    body: pickText(language, popup.es.body, popup.en.body),
    cta: pickText(language, popup.es.cta, popup.en.cta),
  };
  const internal = popup.ctaHref.startsWith("/");

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    // The card is tall on phones: keep the page behind it from scrolling along.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const ctaClass =
    "nm-transition group inline-flex h-14 w-full items-center justify-center gap-3 rounded-pill bg-white px-8 text-base font-semibold text-neutral-900 shadow-soft-lg hover:bg-white/90 active:scale-[.98] sm:h-16 sm:text-lg";
  const ctaContent = (
    <>
      {text.cta}
      <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
    </>
  );

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4 backdrop-blur-[2px] sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={text.title}
        onClick={(event) => event.stopPropagation()}
        className="relative isolate flex max-h-full min-h-[34rem] w-full max-w-[22rem] animate-nm-in flex-col overflow-y-auto rounded-soft-lg bg-nm-accent shadow-[0_30px_80px_-10px_rgba(0,0,0,.8)] ring-1 ring-white/30 sm:min-h-[40rem] sm:max-w-[26rem]"
      >
        {/* Heavily blurred picture as the backdrop, with a light veil so the text stays readable. Scaled up so the blur doesn't leave pale edges. */}
        <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
          {popup.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={popup.imageUrl} alt="" className="size-full scale-125 object-cover blur-[18px] saturate-110" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/30 to-black/55" />
        </div>

        <IconButton
          ref={closeRef}
          size="sm"
          label={closeLabel}
          onClick={onClose}
          className="absolute right-3 top-3 z-20 !rounded-full !bg-white/90 !text-neutral-800 sm:right-4 sm:top-4"
        >
          <X className="size-4" aria-hidden="true" />
        </IconButton>

        <div className="flex flex-1 flex-col items-center gap-6 px-7 pb-8 pt-16 text-center sm:px-9 sm:pb-10">
          {popup.logoUrl && (
            <div className="relative isolate">
              {/* Soft light glow (no box) so a dark logo stays readable on the dark photo. The logo itself is left untouched. */}
              <span
                aria-hidden="true"
                className="absolute -inset-x-10 -inset-y-6 -z-10 bg-[radial-gradient(closest-side,rgba(255,255,255,.95),rgba(255,255,255,.8)_55%,rgba(255,255,255,0))]"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={popup.logoUrl} alt="" className="h-14 w-auto max-w-[17rem] object-contain sm:h-16" />
            </div>
          )}

          {/* The message sits in the free space between the logo and the button. */}
          <div className="my-auto flex flex-col items-center gap-5 sm:gap-6">
            {text.eyebrow && (
              <span className="inline-flex max-w-full items-center gap-2.5 rounded-pill bg-nm-accent px-5 py-2.5 text-center text-xs font-extrabold uppercase leading-snug tracking-[0.14em] text-nm-accent-fg shadow-[0_6px_20px_rgba(0,0,0,.45)] ring-2 ring-white/50 sm:text-base">
                <CalendarDays className="size-5 shrink-0" aria-hidden="true" />
                {text.eyebrow}
              </span>
            )}
            <h2 className="font-heading text-4xl leading-[1.05] text-white [text-shadow:0_2px_4px_rgba(0,0,0,.5),0_4px_28px_rgba(0,0,0,.6)] sm:text-5xl">
              {text.title}
            </h2>
            {text.body && (
              <p className="whitespace-pre-line text-base leading-7 text-white [text-shadow:0_1px_3px_rgba(0,0,0,.7),0_2px_14px_rgba(0,0,0,.5)] sm:text-lg sm:leading-8">
                {text.body}
              </p>
            )}
          </div>

          <div className="w-full space-y-2">
            {text.cta &&
              (preview ? (
                <button type="button" className={ctaClass}>
                  {ctaContent}
                </button>
              ) : internal ? (
                <Link href={withLocalePrefix(popup.ctaHref, language)} onClick={onClose} className={ctaClass}>
                  {ctaContent}
                </Link>
              ) : (
                <a href={popup.ctaHref} target="_blank" rel="noopener noreferrer" onClick={onClose} className={ctaClass}>
                  {ctaContent}
                </a>
              ))}
            <button
              type="button"
              onClick={onClose}
              className="nm-transition h-11 w-full rounded-pill text-sm font-medium text-white/85 [text-shadow:0_1px_3px_rgba(0,0,0,.7)] hover:text-white"
            >
              {dismissLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function storage(kind: "session" | "local"): Storage | null {
  try {
    return kind === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null; // Blocked storage (private mode, strict settings): just show the popup.
  }
}

/** Whether this visitor already closed this version of the popup, per the frequency chosen in the admin. */
function alreadySeen(popup: PopupPromo, id: string, today: string): boolean {
  const store = storage(popup.frequency === "day" ? "local" : "session");
  try {
    const seen = JSON.parse(store?.getItem(SEEN_KEY) ?? "null") as { id?: string; date?: string } | null;
    if (seen?.id !== id) return false;
    return popup.frequency === "session" || seen.date === today;
  } catch {
    return false;
  }
}

function markSeen(popup: PopupPromo, id: string, today: string) {
  try {
    storage(popup.frequency === "day" ? "local" : "session")?.setItem(SEEN_KEY, JSON.stringify({ id, date: today }));
  } catch {
    // Not being able to remember it only means it may show again.
  }
}

/** Welcome pop-up: shows it if today's schedule and the visitor's history allow. */
export function PromoPopup() {
  const { language, t } = useLanguage();
  const { promotions } = usePromotions();
  const popup = promotions?.popup ?? null;
  const updatedAt = promotions?.updatedAt ?? null;
  const [shown, setShown] = useState<{ popup: PopupPromo; id: string; today: string } | null>(null);

  useEffect(() => {
    if (!popup) return;
    let timer: number | undefined;
    let cancelled = false;

    (async () => {
      const now = new Date();
      const { date: today } = argentinaDay(now);
      const id = updatedAt ?? "default";
      if (!isPopupScheduledNow(popup, now) || alreadySeen(popup, id, today)) return;

      // Wait for the pictures so the popup doesn't open with empty gaps that then jump.
      const preload = (url: string | null) =>
        new Promise<void>((resolve) => {
          if (!url) return resolve();
          const image = new window.Image();
          image.onload = image.onerror = () => resolve();
          image.src = url;
        });
      const delayed = new Promise<void>((resolve) => {
        timer = window.setTimeout(resolve, popup.delaySeconds * 1000);
      });
      await Promise.all([preload(popup.imageUrl), preload(popup.logoUrl), delayed]);
      if (!cancelled) setShown({ popup, id, today });
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [popup, updatedAt]);

  const close = useCallback(() => {
    if (shown) markSeen(shown.popup, shown.id, shown.today);
    setShown(null);
  }, [shown]);

  if (!shown) return null;
  return (
    <PromoPopupCard
      popup={shown.popup}
      language={language}
      closeLabel={t("promo.close")}
      dismissLabel={t("promo.dismiss")}
      onClose={close}
    />
  );
}
