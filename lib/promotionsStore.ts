import { promises as fs } from "node:fs";
import path from "node:path";
import { head, put } from "@vercel/blob";
import { isCatalogCloudStorageConfigured } from "./catalogStore";
import {
  DEFAULT_PROMOTIONS,
  MAX_ITEMS,
  PROMOTION_SECTIONS,
  isAllowedPromoImageUrl,
  isValidCtaHref,
  parsePromotions,
  toPublicPromotions,
  type PromotionSection,
  type PromotionsSettings,
  type PublicPromotions,
} from "./promotionsShared";
import { getStorePhotoSettings } from "./storePhotoStore";

const PROMOTIONS_BLOB_PATH = "site/promotions.json";
const LOCAL_PROMOTIONS_PATH = path.join(process.cwd(), ".data", "promotions.json");

export async function getPromotions(): Promise<PromotionsSettings> {
  if (isCatalogCloudStorageConfigured()) {
    try {
      const metadata = await head(PROMOTIONS_BLOB_PATH);
      const response = await fetch(`${metadata.url}?version=${encodeURIComponent(metadata.etag)}`, {
        cache: "no-store",
      });
      if (response.ok) return parsePromotions(await response.json());
    } catch {
      // Nothing saved yet: fall through to local/default.
    }
  }

  try {
    return parsePromotions(JSON.parse(await fs.readFile(LOCAL_PROMOTIONS_PATH, "utf8")));
  } catch {
    return structuredClone(DEFAULT_PROMOTIONS);
  }
}

/** What the site shows: only what is switched on. Day and date rules are checked in the browser, at the visitor's today. */
export async function getPublicPromotions(): Promise<PublicPromotions> {
  const [settings, storePhoto] = await Promise.all([getPromotions(), getStorePhotoSettings()]);
  return toPublicPromotions(settings, storePhoto.photoUrl);
}

type Raw = Record<string, unknown>;

function record(value: unknown): Raw {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Raw) : {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function checkSchedule(label: string, item: Raw) {
  const { startsAt, endsAt } = item;
  if (typeof startsAt === "string" && typeof endsAt === "string" && startsAt && endsAt && startsAt > endsAt) {
    throw new Error(`${label}: la fecha de fin no puede ser anterior a la de inicio.`);
  }
}

function checkLink(label: string, href: unknown, cta: unknown) {
  const link = text(href);
  if (link && !isValidCtaHref(link)) {
    throw new Error(`${label}: el link tiene que empezar con / (una página del sitio) o con https://.`);
  }
  if (text(cta) && !link) throw new Error(`${label}: escribiste el texto del link pero falta el link.`);
}

function checkList(name: string, value: unknown, check: (item: Raw, label: string) => void) {
  if (!Array.isArray(value)) throw new Error(`${name}: formato inválido.`);
  if (value.length > MAX_ITEMS) throw new Error(`${name}: se pueden cargar hasta ${MAX_ITEMS}.`);
  value.forEach((raw, index) => {
    const item = record(raw);
    const label = `${name} ${index + 1}`;
    checkSchedule(label, item);
    check(item, label);
  });
}

/** Rejects what the public parser would silently repair, so the admin hears about mistakes instead of losing them. */
function validate(patch: Raw) {
  if ("popup" in patch) {
    const data = record(patch.popup);
    const es = record(data.es);
    const label = "Pop-up";
    if (data.imageUrl != null && !isAllowedPromoImageUrl(data.imageUrl)) throw new Error("La imagen no es válida.");
    if (data.logoUrl != null && !isAllowedPromoImageUrl(data.logoUrl)) throw new Error("El logo no es válido.");
    checkSchedule(label, data);
    if (text(es.cta)) checkLink(label, data.ctaHref, es.cta);
    if (data.enabled === true && !text(es.title)) throw new Error("Escribí el título en español para activar el pop-up.");
  }

  if ("announcements" in patch) {
    checkList("Anuncio", patch.announcements, (item, label) => {
      const es = record(item.es);
      checkLink(label, item.href, es.cta);
      if (item.enabled === true && !text(es.text)) throw new Error(`${label}: escribí el texto en español para activarlo.`);
    });
  }

  if ("banners" in patch) {
    checkList("Banner", patch.banners, (item, label) => {
      const es = record(item.es);
      if (item.imageUrl != null && !isAllowedPromoImageUrl(item.imageUrl)) throw new Error(`${label}: la imagen no es válida.`);
      checkLink(label, item.href, es.cta);
      if (item.enabled === true && !text(es.title)) throw new Error(`${label}: escribí el título en español para activarlo.`);
    });
  }

  if ("notices" in patch) {
    checkList("Aviso", patch.notices, (item, label) => {
      if (item.enabled === true && !text(record(item.es).text)) throw new Error(`${label}: escribí el texto en español para activarlo.`);
    });
  }

  if ("badges" in patch) {
    checkList("Sello", patch.badges, (item, label) => {
      if (item.enabled !== true) return;
      if (!text(record(item.es).text)) throw new Error(`${label}: escribí el texto en español para activarlo.`);
      const ids = (value: unknown) => (Array.isArray(value) ? value.length : 0);
      if (item.scope === "categories" && ids(item.categoryIds) === 0) throw new Error(`${label}: elegí al menos una categoría.`);
      if (item.scope === "products" && ids(item.productIds) === 0) throw new Error(`${label}: elegí al menos un producto.`);
    });
  }
}

/** Saves only the sections present in `input`; the others stay as they are. */
export async function savePromotions(input: unknown): Promise<PromotionsSettings> {
  const patch = record(input);
  validate(patch);

  const current = await getPromotions();
  const merged: Raw = { ...current };
  for (const section of PROMOTION_SECTIONS) {
    if (section in patch) merged[section] = patch[section];
  }
  const settings: PromotionsSettings = { ...parsePromotions(merged), updatedAt: new Date().toISOString() };

  if (isCatalogCloudStorageConfigured()) {
    await put(PROMOTIONS_BLOB_PATH, JSON.stringify(settings), {
      access: "public",
      allowOverwrite: true,
      cacheControlMaxAge: 60,
      contentType: "application/json",
    });
    return settings;
  }

  if (process.env.VERCEL) {
    throw new Error("Conectá Vercel Blob antes de guardar cambios en producción.");
  }

  await fs.mkdir(path.dirname(LOCAL_PROMOTIONS_PATH), { recursive: true });
  await fs.writeFile(LOCAL_PROMOTIONS_PATH, JSON.stringify(settings, null, 2), "utf8");
  return settings;
}

/** Puts one section back to what ships with the site. */
export function resetPromotionSection(section: PromotionSection): Promise<PromotionsSettings> {
  return savePromotions({ [section]: structuredClone(DEFAULT_PROMOTIONS[section]) });
}
