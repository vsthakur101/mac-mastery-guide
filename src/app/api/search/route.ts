import { NextRequest, NextResponse } from "next/server";
import { searchGuides } from "@/db/search";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const results = searchGuides(q);
  return NextResponse.json({ results });
}
