import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isCatalogCloudStorageConfigured } from "@/lib/catalogStore";
import { PROMOTION_SECTIONS, promotionImageUrls, type PromotionSection } from "@/lib/promotionsShared";
import { getPromotions, resetPromotionSection, savePromotions } from "@/lib/promotionsStore";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(await getPromotions());
}

/** Body: any of the sections ({ popup }, { announcements }, ...). Only those present are saved. */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const previous = await getPromotions();
    const settings = await savePromotions(body);
    await removeUnusedBlobs(promotionImageUrls(previous), promotionImageUrls(settings));
    revalidatePath("/", "layout");
    return NextResponse.json(settings);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudieron guardar las promociones." },
      { status: 400 },
    );
  }
}

/** ?section=popup|announcements|... goes back to what ships with the site for that section only. */
export async function DELETE(request: NextRequest) {
  const section = request.nextUrl.searchParams.get("section");
  if (!PROMOTION_SECTIONS.includes(section as PromotionSection)) {
    return NextResponse.json({ error: "Indicá qué sección restaurar." }, { status: 400 });
  }
  try {
    const previous = await getPromotions();
    const settings = await resetPromotionSection(section as PromotionSection);
    await removeUnusedBlobs(promotionImageUrls(previous), promotionImageUrls(settings));
    revalidatePath("/", "layout");
    return NextResponse.json(settings);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudieron restaurar las promociones." },
      { status: 500 },
    );
  }
}

// Best effort: leaving an orphaned file in Blob is harmless, failing the save is not.
async function removeUnusedBlobs(before: string[], after: string[]) {
  if (!isCatalogCloudStorageConfigured()) return;
  const stillUsed = new Set(after);
  const unused = [...new Set(before)].filter((url) => url.startsWith("https://") && !stillUsed.has(url));
  if (unused.length === 0) return;
  try {
    await del(unused);
  } catch (error) {
    console.error("[admin/promotions] No se pudieron borrar las imágenes anteriores:", error);
  }
}
