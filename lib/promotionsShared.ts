/** Rules shared by every kind of promotion: on/off, days of the week and an optional date range. */
export interface PromoSchedule {
  enabled: boolean;
  /** 0 = domingo ... 6 = sábado. Vacío = todos los días. */
  weekdays: number[];
  /** Fechas "YYYY-MM-DD" (hora argentina), inclusivas. */
  startsAt: string | null;
  endsAt: string | null;
}

// ─── Pop-up de bienvenida ────────────────────────────────────────────────────

export interface PopupText {
  /** Etiqueta corta sobre el título, por ejemplo "Miércoles y sábados". */
  eyebrow: string;
  title: string;
  body: string;
  /** Texto del botón. Vacío = el pop-up no lleva botón. */
  cta: string;
}

export type PopupFrequency = "session" | "day";

export interface PopupPromo extends PromoSchedule {
  imageUrl: string | null;
  /** Logo que se apoya sobre la imagen, por ejemplo el de Mercado Pago. */
  logoUrl: string | null;
  /** Ruta interna ("/catalogo") o link completo ("https://..."). */
  ctaHref: string;
  es: PopupText;
  en: PopupText;
  delaySeconds: number;
  frequency: PopupFrequency;
}

// ─── Barra de anuncios ───────────────────────────────────────────────────────

export interface AnnouncementText {
  text: string;
  /** Texto del link. Vacío = el mensaje no lleva link. */
  cta: string;
}

export interface AnnouncementPromo extends PromoSchedule {
  id: string;
  href: string;
  es: AnnouncementText;
  en: AnnouncementText;
}

// ─── Banner grande en la home ────────────────────────────────────────────────

export const BANNER_POSITIONS = [
  { value: "top", label: "Arriba, debajo del inicio" },
  { value: "categories", label: "Después de las categorías" },
  { value: "products", label: "Después de los productos" },
  { value: "end", label: "Al final, antes de las reseñas" },
] as const;

export type BannerPosition = (typeof BANNER_POSITIONS)[number]["value"];

export interface BannerText {
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
}

export interface BannerPromo extends PromoSchedule {
  id: string;
  position: BannerPosition;
  imageUrl: string | null;
  href: string;
  es: BannerText;
  en: BannerText;
}

// ─── Avisos en la ficha de producto y el carrito ─────────────────────────────

export const NOTICE_ICONS = [
  { value: "card", label: "Tarjeta" },
  { value: "cash", label: "Efectivo" },
  { value: "truck", label: "Envío" },
  { value: "tag", label: "Etiqueta" },
  { value: "calendar", label: "Calendario" },
  { value: "gift", label: "Regalo" },
] as const;

export const NOTICE_PLACES = [
  { value: "both", label: "En el producto y en el carrito" },
  { value: "product", label: "Solo en el producto" },
  { value: "cart", label: "Solo en el carrito" },
] as const;

export type NoticeIcon = (typeof NOTICE_ICONS)[number]["value"];
export type NoticePlace = (typeof NOTICE_PLACES)[number]["value"];

export interface NoticePromo extends PromoSchedule {
  id: string;
  icon: NoticeIcon;
  where: NoticePlace;
  es: { text: string };
  en: { text: string };
}

// ─── Sellos en productos ─────────────────────────────────────────────────────

export const BADGE_TONES = [
  { value: "accent", label: "Marrón (marca)" },
  { value: "red", label: "Rojo" },
  { value: "green", label: "Verde" },
  { value: "dark", label: "Negro" },
] as const;

export const BADGE_SCOPES = [
  { value: "all", label: "Todos los productos" },
  { value: "categories", label: "Algunas categorías" },
  { value: "products", label: "Algunos productos" },
] as const;

export type BadgeTone = (typeof BADGE_TONES)[number]["value"];
export type BadgeScope = (typeof BADGE_SCOPES)[number]["value"];

export interface BadgePromo extends PromoSchedule {
  id: string;
  tone: BadgeTone;
  scope: BadgeScope;
  categoryIds: string[];
  productIds: string[];
  es: { text: string };
  en: { text: string };
}

// ─── Todo junto ──────────────────────────────────────────────────────────────

export interface PromotionsSettings {
  popup: PopupPromo;
  announcements: AnnouncementPromo[];
  banners: BannerPromo[];
  notices: NoticePromo[];
  badges: BadgePromo[];
  updatedAt: string | null;
}

export const PROMOTION_SECTIONS = ["popup", "announcements", "banners", "notices", "badges"] as const;
export type PromotionSection = (typeof PROMOTION_SECTIONS)[number];

/** What the site reads: only what is switched on, with the pop-up's backdrop already resolved. */
export interface PublicPromotions {
  popup: PopupPromo | null;
  announcements: AnnouncementPromo[];
  banners: BannerPromo[];
  notices: NoticePromo[];
  badges: BadgePromo[];
  updatedAt: string | null;
}

/** Mercado Pago's logo, shipped with the site (public/mercadopago.png) so the default pop-up works without any upload. */
export const MERCADO_PAGO_LOGO_URL = "/mercadopago.png";

export const POPUP_LIMITS = { eyebrow: 40, title: 80, body: 300, cta: 30, delaySeconds: 60 } as const;
export const ANNOUNCEMENT_LIMITS = { text: 140, cta: 24 } as const;
export const BANNER_LIMITS = { eyebrow: 40, title: 80, body: 240, cta: 30 } as const;
export const NOTICE_LIMITS = { text: 140 } as const;
export const BADGE_LIMITS = { text: 20 } as const;
export const MAX_ITEMS = 12;

export const DEFAULT_PROMOTIONS: PromotionsSettings = {
  popup: {
    enabled: false,
    imageUrl: null,
    logoUrl: MERCADO_PAGO_LOGO_URL,
    ctaHref: "/catalogo",
    es: {
      eyebrow: "Miércoles y sábados",
      title: "Hasta 6 cuotas sin interés",
      body: "Comprá tus muebles pagando con Mercado Pago.",
      cta: "Ver catálogo",
    },
    en: {
      eyebrow: "Wednesdays and Saturdays",
      title: "Up to 6 interest-free installments",
      body: "Buy your furniture paying with Mercado Pago.",
      cta: "Browse the catalog",
    },
    weekdays: [3, 6],
    startsAt: null,
    endsAt: null,
    delaySeconds: 2,
    frequency: "session",
  },
  // The three messages the site always showed on top of the home, now editable.
  announcements: [
    {
      id: "efectivo",
      enabled: true,
      weekdays: [],
      startsAt: null,
      endsAt: null,
      href: "/catalogo",
      es: { text: "Pagando en efectivo tenés el mejor precio", cta: "Ver catálogo" },
      en: { text: "Best price when paying cash", cta: "View catalog" },
    },
    {
      id: "retiro",
      enabled: true,
      weekdays: [],
      startsAt: null,
      endsAt: null,
      href: "",
      es: { text: "Retiro gratis en nuestro taller de Tigre", cta: "" },
      en: { text: "Free pickup at our workshop in Tigre", cta: "" },
    },
    {
      id: "a-medida",
      enabled: true,
      weekdays: [],
      startsAt: null,
      endsAt: null,
      href: "/catalogo#a-medida",
      es: { text: "¿Necesitás otra medida? La fabricamos a tu medida", cta: "Cotizar" },
      en: { text: "Need a different size? We make it to measure", cta: "Get a quote" },
    },
  ],
  banners: [],
  notices: [
    {
      id: "cuotas",
      enabled: false,
      icon: "card",
      where: "both",
      weekdays: [3, 6],
      startsAt: null,
      endsAt: null,
      es: { text: "Miércoles y sábados: hasta 6 cuotas sin interés con Mercado Pago." },
      en: { text: "Wednesdays and Saturdays: up to 6 interest-free installments with Mercado Pago." },
    },
  ],
  badges: [],
  updatedAt: null,
};

const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;
const LOCAL_UPLOAD = /^\/uploads\/promo\/[a-z0-9._-]+$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Accepts the bundled logo, local dev uploads, or files in a Vercel Blob store. Used for pictures and logos. */
export function isAllowedPromoImageUrl(value: unknown): value is string {
  return typeof value === "string" && (value === MERCADO_PAGO_LOGO_URL || LOCAL_UPLOAD.test(value) || BLOB_HOST.test(value));
}

export function isValidCtaHref(value: string): boolean {
  return (value.startsWith("/") && !value.startsWith("//")) || /^https:\/\/\S+$/i.test(value);
}

// ─── Reading what is stored ──────────────────────────────────────────────────

type Raw = Record<string, unknown>;

function record(value: unknown): Raw {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : {};
}

function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim().slice(0, max) : "";
}

function pick<T extends string>(value: unknown, allowed: readonly { value: T }[], fallback: T): T {
  return allowed.some((option) => option.value === value) ? (value as T) : fallback;
}

function cleanDate(value: unknown): string | null {
  return typeof value === "string" && DATE.test(value) ? value : null;
}

function cleanHref(value: unknown): string {
  const href = typeof value === "string" ? value.trim() : "";
  return isValidCtaHref(href) ? href : "";
}

function cleanWeekdays(value: unknown, fallback: number[]): number[] {
  if (!Array.isArray(value)) return fallback;
  const days = value.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6);
  return [...new Set(days)].sort((a, b) => a - b);
}

function cleanSchedule(data: Raw, weekdaysFallback: number[] = []): PromoSchedule {
  return {
    enabled: data.enabled === true,
    weekdays: cleanWeekdays(data.weekdays, weekdaysFallback),
    startsAt: cleanDate(data.startsAt),
    endsAt: cleanDate(data.endsAt),
  };
}

function cleanIdList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 80))];
}

/** Keeps at most MAX_ITEMS entries, each with a usable, unique id. */
function cleanList<T extends { id: string }>(value: unknown, clean: (data: Raw, id: string) => T): T[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.slice(0, MAX_ITEMS).map((raw, index) => {
    const data = record(raw);
    const given = typeof data.id === "string" ? data.id.trim().slice(0, 40) : "";
    let id = /^[a-z0-9-]+$/i.test(given) ? given : `item-${index + 1}`;
    while (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    return clean(data, id);
  });
}

function parsePopup(value: unknown): PopupPromo {
  const data = record(value);
  const defaults = DEFAULT_PROMOTIONS.popup;
  const text = (raw: unknown, fallback: PopupText): PopupText => {
    const t = record(raw);
    return {
      // Popups saved before the label existed stay without one instead of inheriting the default's.
      eyebrow: typeof t.eyebrow === "string" ? str(t.eyebrow, POPUP_LIMITS.eyebrow) : "",
      title: typeof t.title === "string" ? str(t.title, POPUP_LIMITS.title) : fallback.title,
      body: typeof t.body === "string" ? str(t.body, POPUP_LIMITS.body) : fallback.body,
      cta: typeof t.cta === "string" ? str(t.cta, POPUP_LIMITS.cta) : fallback.cta,
    };
  };
  const delay = Number(data.delaySeconds);

  return {
    ...cleanSchedule(data, defaults.weekdays),
    imageUrl: isAllowedPromoImageUrl(data.imageUrl) ? data.imageUrl : null,
    logoUrl: isAllowedPromoImageUrl(data.logoUrl) ? data.logoUrl : null,
    ctaHref: cleanHref(data.ctaHref) || defaults.ctaHref,
    es: text(data.es, defaults.es),
    en: text(data.en, defaults.en),
    delaySeconds: Number.isFinite(delay) ? Math.min(POPUP_LIMITS.delaySeconds, Math.max(0, Math.round(delay))) : defaults.delaySeconds,
    frequency: data.frequency === "day" ? "day" : "session",
  };
}

function parseAnnouncements(value: unknown): AnnouncementPromo[] {
  const text = (raw: unknown): AnnouncementText => ({
    text: str(record(raw).text, ANNOUNCEMENT_LIMITS.text),
    cta: str(record(raw).cta, ANNOUNCEMENT_LIMITS.cta),
  });
  return cleanList(value, (data, id) => ({
    id,
    ...cleanSchedule(data),
    href: cleanHref(data.href),
    es: text(data.es),
    en: text(data.en),
  }));
}

function parseBanners(value: unknown): BannerPromo[] {
  const text = (raw: unknown): BannerText => {
    const t = record(raw);
    return {
      eyebrow: str(t.eyebrow, BANNER_LIMITS.eyebrow),
      title: str(t.title, BANNER_LIMITS.title),
      body: str(t.body, BANNER_LIMITS.body),
      cta: str(t.cta, BANNER_LIMITS.cta),
    };
  };
  return cleanList(value, (data, id) => ({
    id,
    ...cleanSchedule(data),
    position: pick(data.position, BANNER_POSITIONS, "top"),
    imageUrl: isAllowedPromoImageUrl(data.imageUrl) ? data.imageUrl : null,
    href: cleanHref(data.href),
    es: text(data.es),
    en: text(data.en),
  }));
}

function parseNotices(value: unknown): NoticePromo[] {
  return cleanList(value, (data, id) => ({
    id,
    ...cleanSchedule(data),
    icon: pick(data.icon, NOTICE_ICONS, "tag"),
    where: pick(data.where, NOTICE_PLACES, "both"),
    es: { text: str(record(data.es).text, NOTICE_LIMITS.text) },
    en: { text: str(record(data.en).text, NOTICE_LIMITS.text) },
  }));
}

function parseBadges(value: unknown): BadgePromo[] {
  return cleanList(value, (data, id) => ({
    id,
    ...cleanSchedule(data),
    tone: pick(data.tone, BADGE_TONES, "accent"),
    scope: pick(data.scope, BADGE_SCOPES, "all"),
    categoryIds: cleanIdList(data.categoryIds),
    productIds: cleanIdList(data.productIds),
    es: { text: str(record(data.es).text, BADGE_LIMITS.text) },
    en: { text: str(record(data.en).text, BADGE_LIMITS.text) },
  }));
}

/**
 * Reads whatever is stored and always returns well-formed settings. A section that was never saved
 * (older files only had the pop-up) falls back to its default; one saved as an empty list stays empty.
 */
export function parsePromotions(value: unknown): PromotionsSettings {
  const root = record(value);
  const defaults = DEFAULT_PROMOTIONS;
  return {
    popup: parsePopup(root.popup),
    announcements: Array.isArray(root.announcements) ? parseAnnouncements(root.announcements) : structuredClone(defaults.announcements),
    banners: Array.isArray(root.banners) ? parseBanners(root.banners) : [],
    notices: Array.isArray(root.notices) ? parseNotices(root.notices) : structuredClone(defaults.notices),
    badges: Array.isArray(root.badges) ? parseBadges(root.badges) : [],
    updatedAt: typeof root.updatedAt === "string" ? root.updatedAt : null,
  };
}

// ─── Deciding what shows right now ───────────────────────────────────────────

const AR_TIME_ZONE = "America/Argentina/Buenos_Aires";
const WEEKDAYS: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Today's date and weekday in Argentina, whatever the visitor's own time zone is. */
export function argentinaDay(now: Date): { date: string; weekday: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: AR_TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, weekday: WEEKDAYS[parts.weekday] };
}

/** Whether a promotion is switched on and today's weekday and date fall inside its rules. */
export function isScheduledNow(item: PromoSchedule, now: Date): boolean {
  if (!item.enabled) return false;
  const { date, weekday } = argentinaDay(now);
  if (item.weekdays.length > 0 && !item.weekdays.includes(weekday)) return false;
  if (item.startsAt && date < item.startsAt) return false;
  if (item.endsAt && date > item.endsAt) return false;
  return true;
}

export function hasNoSchedule(item: PromoSchedule): boolean {
  return item.weekdays.length === 0 && !item.startsAt && !item.endsAt;
}

/**
 * The items that apply now. Without a clock yet (server render, first paint) only the ones with no day or
 * date rules are kept, since those are right on any day; the rest join once the browser knows today.
 */
export function scheduledNow<T extends PromoSchedule>(items: T[], now: Date | null): T[] {
  return items.filter((item) => (now ? isScheduledNow(item, now) : item.enabled && hasNoSchedule(item)));
}

/** The pop-up's own rules plus having something to say. */
export function isPopupScheduledNow(popup: PopupPromo, now: Date): boolean {
  return popup.es.title.trim().length > 0 && isScheduledNow(popup, now);
}

export function badgeAppliesTo(badge: BadgePromo, product: { id: string; categoryId: string }): boolean {
  if (badge.scope === "categories") return badge.categoryIds.includes(product.categoryId);
  if (badge.scope === "products") return badge.productIds.includes(product.id);
  return true;
}

/** Every uploaded picture the settings point to, so replaced or removed ones can be cleaned up. */
export function promotionImageUrls(settings: PromotionsSettings): string[] {
  const urls = [settings.popup.imageUrl, settings.popup.logoUrl, ...settings.banners.map((banner) => banner.imageUrl)];
  return urls.filter((url): url is string => typeof url === "string");
}

export function toPublicPromotions(settings: PromotionsSettings, popupBackdropUrl: string): PublicPromotions {
  const { popup } = settings;
  return {
    // Without a picture of its own the pop-up uses the photo of the store (the one edited under Local).
    popup: popup.enabled ? { ...popup, imageUrl: popup.imageUrl ?? popupBackdropUrl } : null,
    announcements: settings.announcements.filter((item) => item.enabled),
    banners: settings.banners.filter((item) => item.enabled),
    notices: settings.notices.filter((item) => item.enabled),
    badges: settings.badges.filter((item) => item.enabled),
    updatedAt: settings.updatedAt,
  };
}
