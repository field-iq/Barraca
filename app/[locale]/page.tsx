import type { Metadata } from "next";
import { Hero } from "@/components/marketing/hero";
import { HomeFaq } from "@/components/seo/HomeSeoText";
import { getCatalog } from "@/lib/catalogStore";
import { getGoogleReviews } from "@/lib/googleReviews";
import { getHomeReviews } from "@/lib/reviews";
import { DEFAULT_HERO, DEFAULT_HERO_MOBILE_VIDEO, getHeroSettings } from "@/lib/heroStore";
import { getPublicPromotions } from "@/lib/promotionsStore";
import { getStorePhotoSettings } from "@/lib/storePhotoStore";
import {
  BUSINESS_NAME, HOME_SEO, businessSchema, faqSchema, jsonLd, localePath, pageAlternates, toLocale, websiteSchema,
} from "@/lib/seo";
import { HomeContent } from "./HomeContent";

// Re-render at most once a minute; saving from /admin also revalidates immediately.
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const seo = HOME_SEO[locale];
  return {
    title: { absolute: seo.title },
    description: seo.description,
    keywords:
      locale === "en"
        ? ["custom wooden furniture", "solid wood furniture", "furniture in Tigre", "custom dining tables", "reclaimed wood furniture", "furniture Buenos Aires", "reclaimed wood", "recycled wood furniture", "upcycled furniture", "circular economy", "sustainable furniture", "second life furniture", "reuse"]
        : ["muebles de madera", "muebles a medida", "muebles en Tigre", "mesas de madera maciza", "mesas a medida", "muebles de madera recuperada", "muebles zona norte", "madera recuperada", "madera reciclada", "muebles reciclados", "reciclaje", "reciclado", "segunda vida", "economía circular", "muebles circulares", "reutilizar madera", "reutilización", "muebles sustentables"],
    alternates: pageAlternates("/", locale),
    // Page-level openGraph replaces the layout's whole object, so repeat the shared fields.
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: localePath("/", locale),
      locale: locale === "en" ? "en_US" : "es_AR",
      type: "website",
      siteName: BUSINESS_NAME,
      images: [{ url: "/hero-poster.jpg", alt: "La Barraca de Juan, muebles y deco en Tigre" }],
    },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = toLocale((await params).locale);
  const [hero, storePhoto, catalog, promotions] = await Promise.all([
    getHeroSettings(),
    getStorePhotoSettings(),
    getCatalog(),
    getPublicPromotions(),
  ]);
  const { reviews, isSample } = getHomeReviews();
  const google = await getGoogleReviews(locale);
  return (
    <>
      {[businessSchema(locale), websiteSchema(), faqSchema(locale)].map((data, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      ))}
      <HomeContent
        catalog={catalog}
        storePhotoUrl={storePhoto.photoUrl}
        reviews={reviews}
        reviewsAreSample={isSample}
        google={google}
        announcements={promotions.announcements}
        banners={promotions.banners}
        faq={<HomeFaq locale={locale} />}
        hero={
          // La key evita el aviso de React "Each child in a list should have a unique key": este elemento
          // se arma acá en el servidor y HomeContent (componente de cliente) lo pone entre los hijos de <main>.
          <Hero
            key="hero"
            title={HOME_SEO[locale].h1}
            videoSrc={hero.videoUrl}
            mobileVideoSrc={hero.videoUrl === DEFAULT_HERO.videoUrl ? DEFAULT_HERO_MOBILE_VIDEO : undefined}
            posterSrc={hero.posterUrl ?? undefined}
          />
        }
      />
    </>
  );
}
