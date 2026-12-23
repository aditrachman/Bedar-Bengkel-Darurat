import { NextRequest, NextResponse } from "next/server";
import type { DatabaseState, Layanan, Order, PatchMekanikInput, PatchOrderInput } from "@/lib/bengkel";
import {
  apakahDbPersisten,
  bacaDatabase,
  buatOrderDb,
  pulihkanDatabaseDb,
  simpanLayananDb,
  ubahMekanikDb,
  ubahOrderDb,
} from "@/lib/db.server";

export const dynamic = "force-dynamic";

type DbPostPayload =
  | { aksi: "buatOrder"; order?: Partial<Order> }
  | { aksi: "ubahOrder"; idOrder?: string; patch?: PatchOrderInput }
  | { aksi: "ubahMekanik"; idMekanik?: string; patch?: PatchMekanikInput }
  | { aksi: "simpanLayanan"; layanan?: Layanan[] }
  | { aksi: "pulihkan"; state?: Partial<DatabaseState> };

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  try {
    const db = bacaDatabase();
    const persistent = apakahDbPersisten();
    const sinceParam = request.nextUrl.searchParams.get("since");
    const since = sinceParam !== null ? Number(sinceParam) : NaN;

    if (Number.isFinite(since) && since === db.version) {
      return NextResponse.json(
        { unchanged: true, version: db.version, persistent },
        { headers: NO_STORE },
      );
    }

    return NextResponse.json(
      { ...db, persistent },
      { headers: NO_STORE },
    );
  } catch (err) {
    console.error("GET /api/db error:", err);
    return NextResponse.json(
      { error: "Gagal membaca database." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as DbPostPayload;
    const persistent = apakahDbPersisten();

    switch (body?.aksi) {
      case "buatOrder": {
        const order = body.order;
        if (!order || typeof order.id !== "string" || typeof order.gejalaId !== "string") {
          return NextResponse.json({ error: "Data order tidak valid." }, { status: 400 });
        }
        const hasil = buatOrderDb(order as Order);
        return NextResponse.json(
          { ...hasil, persistent, db: bacaDatabase() },
          { status: 201, headers: NO_STORE },
        );
      }
      case "ubahOrder": {
        if (typeof body.idOrder !== "string" || !body.idOrder) {
          return NextResponse.json({ error: "ID order tidak valid." }, { status: 400 });
        }
        const hasil = ubahOrderDb(body.idOrder, body.patch ?? {});
        if (!hasil) {
          return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
        }
        return NextResponse.json(
          { ...hasil, persistent, db: bacaDatabase() },
          { headers: NO_STORE },
        );
      }
      case "ubahMekanik": {
        if (typeof body.idMekanik !== "string" || !body.idMekanik) {
          return NextResponse.json({ error: "ID mekanik tidak valid." }, { status: 400 });
        }
        const hasil = ubahMekanikDb(body.idMekanik, body.patch ?? {});
        if (!hasil) {
          return NextResponse.json({ error: "Mekanik tidak ditemukan." }, { status: 404 });
        }
        return NextResponse.json(
          { ...hasil, persistent, db: bacaDatabase() },
          { headers: NO_STORE },
        );
      }
      case "simpanLayanan": {
        if (!Array.isArray(body.layanan)) {
          return NextResponse.json({ error: "Data layanan tidak valid." }, { status: 400 });
        }
        const hasil = simpanLayananDb(body.layanan);
        return NextResponse.json(
          { ...hasil, persistent, db: bacaDatabase() },
          { headers: NO_STORE },
        );
      }
      case "pulihkan": {
        if (!body.state || typeof body.state !== "object") {
          return NextResponse.json({ error: "Data pemulihan tidak valid." }, { status: 400 });
        }
        const db = pulihkanDatabaseDb(body.state);
        return NextResponse.json(
          { ...db, persistent },
          { headers: NO_STORE },
        );
      }
      default:
        return NextResponse.json({ error: "Aksi database tidak dikenal." }, { status: 400 });
    }
  } catch (err) {
    console.error("POST /api/db error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui database." },
      { status: 500 },
    );
  }
}
