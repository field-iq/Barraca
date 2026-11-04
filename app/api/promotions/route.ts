import { NextResponse } from "next/server";
import { getPublicPromotions } from "@/lib/promotionsStore";

export const dynamic = "force-dynamic";

/** What visitors' browsers read on load. Day and date rules are checked in the browser, so this can be cached briefly. */
export async function GET() {
  return NextResponse.json(await getPublicPromotions(), {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  });
}
