import { NextRequest, NextResponse } from "next/server";
import { bacaDatabase } from "@/lib/db.server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const db = bacaDatabase();
    const sinceParam = request.nextUrl.searchParams.get("since");
    const since = sinceParam !== null ? Number(sinceParam) : NaN;

    if (Number.isFinite(since) && since === db.version) {
      return NextResponse.json(
        { unchanged: true, version: db.version },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(db, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("GET /api/db error:", err);
    return NextResponse.json(
      { error: "Gagal membaca database." },
      { status: 500 },
    );
  }
}
