import { NextRequest, NextResponse } from "next/server";
import { ubahMekanikDb, type PatchMekanikInput } from "@/lib/db.server";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as PatchMekanikInput;
    const hasil = ubahMekanikDb(decodeURIComponent(id), body ?? {});
    if (!hasil) {
      return NextResponse.json({ error: "Mekanik tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json(hasil);
  } catch (err) {
    console.error("PATCH /api/mekanik/[id] error:", err);
    return NextResponse.json({ error: "Gagal memperbarui mekanik." }, { status: 500 });
  }
}
