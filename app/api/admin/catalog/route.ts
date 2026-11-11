import { NextRequest, NextResponse } from "next/server";
import { getCatalog, saveCatalog } from "@/lib/catalogStore";
import { BLOB_UNAVAILABLE_MESSAGE } from "@/lib/blobJson";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getCatalog({ strict: true }));
  } catch {
    return NextResponse.json({ error: BLOB_UNAVAILABLE_MESSAGE }, { status: 503 });
  }
}
export async function PUT(request: NextRequest) {
  try {
    const catalog = await saveCatalog(await request.json());
    return NextResponse.json(catalog);
  } catch (error) {
    const message = error instanceof Error ? error.message : "No se pudo guardar el catálogo.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
