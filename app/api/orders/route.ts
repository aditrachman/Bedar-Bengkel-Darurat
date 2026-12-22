import { NextRequest, NextResponse } from "next/server";
import type { Order } from "@/lib/bengkel";
import { buatOrderDb } from "@/lib/db.server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<Order>;
    if (!body || typeof body.id !== "string" || typeof body.gejalaId !== "string") {
      return NextResponse.json({ error: "Data order tidak valid." }, { status: 400 });
    }
    const hasil = buatOrderDb(body as Order);
    return NextResponse.json(hasil, { status: 201 });
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json({ error: "Gagal menyimpan order." }, { status: 500 });
  }
}
