import { notFound } from "next/navigation";
import { DM_Serif_Display, Manrope } from "next/font/google";
import { StoreCartProvider } from "@/components/StoreCartProvider";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import type { Language } from "@/lib/i18n/translations";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { ToastProvider } from "@/components/feedback/toast";
import { PromoPopup } from "@/components/marketing/promo-popup";
import { PromotionsProvider } from "@/components/marketing/PromotionsProvider";

const heading = DM_Serif_Display({ subsets: ["latin"], weight: "400", variable: "--font-heading" });
const body = Manrope({ subsets: ["latin"], variable: "--font-body" });

export function generateStaticParams() {
  return [{ locale: "es" }, { locale: "en" }];
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "es" && locale !== "en") notFound();

  return (
    <LanguageProvider initialLanguage={locale as Language}>
      <ThemeProvider>
        <div className={`nm-theme ${heading.variable} ${body.variable}`}>
          <ToastProvider>
            <PromotionsProvider>
              <StoreCartProvider>{children}</StoreCartProvider>
              <PromoPopup />
            </PromotionsProvider>
          </ToastProvider>
        </div>
      </ThemeProvider>
    </LanguageProvider>
  );
}
