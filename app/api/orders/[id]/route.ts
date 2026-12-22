import { NextRequest, NextResponse } from "next/server";
import { ubahOrderDb, type PatchOrderInput } from "@/lib/db.server";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as PatchOrderInput;
    const hasil = ubahOrderDb(decodeURIComponent(id), body ?? {});
    if (!hasil) {
      return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json(hasil);
  } catch (err) {
    console.error("PATCH /api/orders/[id] error:", err);
    return NextResponse.json({ error: "Gagal memperbarui order." }, { status: 500 });
  }
}
