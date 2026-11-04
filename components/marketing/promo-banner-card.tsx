"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { pickText, withLocalePrefix } from "@/lib/i18n/LanguageContext";
import type { Language } from "@/lib/i18n/translations";
import type { BannerPromo } from "@/lib/promotionsShared";

/**
 * Big banner for the home. With a picture the text sits on a dark veil over it; without one it is a plain
 * panel in the brand colour. In the admin the same card is used for the preview, with a button that stays put.
 */
export function PromoBannerCard({
  banner,
  language,
  preview = false,
}: {
  banner: BannerPromo;
  language: Language;
  preview?: boolean;
}) {
  const text = {
    eyebrow: pickText(language, banner.es.eyebrow, banner.en.eyebrow),
    title: pickText(language, banner.es.title, banner.en.title),
    body: pickText(language, banner.es.body, banner.en.body),
    cta: pickText(language, banner.es.cta, banner.en.cta),
  };
  const withPicture = Boolean(banner.imageUrl);
  const shadow = "[text-shadow:0_2px_4px_rgba(0,0,0,.45),0_4px_24px_rgba(0,0,0,.5)]";
  const ctaClass =
    "nm-transition group inline-flex h-12 items-center justify-center gap-2.5 rounded-pill bg-white px-7 text-sm font-semibold text-neutral-900 shadow-soft-lg hover:bg-white/90 active:scale-[.98] sm:h-14 sm:text-base";
  const ctaContent = (
    <>
      {text.cta}
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
    </>
  );

  return (
    <div className="relative isolate overflow-hidden rounded-soft-lg bg-nm-accent shadow-soft-lg">
      {banner.imageUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={banner.imageUrl} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/75 via-black/45 to-black/10 max-md:bg-gradient-to-b max-md:from-black/70 max-md:via-black/50 max-md:to-black/60" />
        </>
      ) : (
        <div className="absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
          <span className="absolute -right-16 -top-24 size-80 rounded-full bg-white/10" />
          <span className="absolute -bottom-32 right-1/3 size-96 rounded-full bg-black/10" />
        </div>
      )}

      <div className="flex min-h-[18rem] max-w-2xl flex-col items-start justify-center gap-4 px-6 py-10 sm:min-h-[22rem] sm:gap-5 sm:px-12 sm:py-14">
        {text.eyebrow && (
          <span className="inline-block rounded-pill bg-white/90 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-neutral-900 shadow-soft-xs sm:text-sm">
            {text.eyebrow}
          </span>
        )}
        <h2
          className={cn(
            "font-heading text-3xl leading-[1.08] sm:text-5xl",
            withPicture ? `text-white ${shadow}` : "text-nm-accent-fg",
          )}
        >
          {text.title}
        </h2>
        {text.body && (
          <p
            className={cn(
              "max-w-xl whitespace-pre-line text-base leading-7 sm:text-lg sm:leading-8",
              withPicture ? "text-white [text-shadow:0_1px_3px_rgba(0,0,0,.6)]" : "text-nm-accent-fg/90",
            )}
          >
            {text.body}
          </p>
        )}
        {text.cta &&
          banner.href &&
          (preview ? (
            <button type="button" className={cn(ctaClass, "mt-1")}>
              {ctaContent}
            </button>
          ) : banner.href.startsWith("/") ? (
            <Link href={withLocalePrefix(banner.href, language)} className={cn(ctaClass, "mt-1")}>
              {ctaContent}
            </Link>
          ) : (
            <a href={banner.href} target="_blank" rel="noopener noreferrer" className={cn(ctaClass, "mt-1")}>
              {ctaContent}
            </a>
          ))}
      </div>
    </div>
  );
}
