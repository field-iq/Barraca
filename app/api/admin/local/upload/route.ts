import { NextRequest } from "next/server";
import { handleAdminImageUpload } from "@/lib/adminImageUpload";

export const runtime = "nodejs";

export function POST(request: NextRequest) {
  return handleAdminImageUpload(request, "local");
}
