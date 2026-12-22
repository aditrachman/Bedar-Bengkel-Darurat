import { NextRequest, NextResponse } from "next/server";
import type { Layanan } from "@/lib/bengkel";
import { simpanLayananDb } from "@/lib/db.server";

export const dynamic = "force-dynamic";

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json()) as { layanan?: Layanan[] };
    if (!body || !Array.isArray(body.layanan)) {
      return NextResponse.json({ error: "Data layanan tidak valid." }, { status: 400 });
    }
    const hasil = simpanLayananDb(body.layanan);
    return NextResponse.json(hasil);
  } catch (err) {
    console.error("PUT /api/layanan error:", err);
    return NextResponse.json({ error: "Gagal menyimpan tarif layanan." }, { status: 500 });
  }
}
