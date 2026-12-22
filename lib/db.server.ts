import {
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
  openSync,
  closeSync,
} from "node:fs";
import path from "node:path";
import {
  LAYANAN_AWAL,
  MEKANIK_AWAL,
  ORDER_AWAL,
  salinLayanan,
  type Layanan,
  type Mekanik,
  type Order,
  type StatusMekanik,
  type StatusOrder,
} from "./bengkel";
import { normalisasiKendaraan, type KendaraanId } from "./gejala";

export type DatabaseState = {
  version: number;
  updatedAt: string;
  orders: Order[];
  mekanik: Mekanik[];
  layanan: Layanan[];
};

const DB_PATH = process.env.BENGKEL_DB_PATH
  ? path.resolve(process.env.BENGKEL_DB_PATH)
  : path.join(process.cwd(), "data", "bengkel-db.json");

const LOCK_PATH = `${DB_PATH}.lock`;
const LOCK_STALE_MS = 5000;
const LOCK_TIMEOUT_MS = 5000;

function pastikanFolder() {
  mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

function normalisasiMekanik(daftar: Mekanik[]): Mekanik[] {
  return daftar.map((item) => {
    const sah = Array.isArray(item.layananKendaraan)
      ? Array.from(
          new Set(
            item.layananKendaraan.filter(
              (k): k is KendaraanId => k === "mobil" || k === "motor",
            ),
          ),
        )
      : [];
    return {
      ...item,
      layananKendaraan: sah.length > 0 ? sah : ["mobil", "motor"],
    };
  });
}

function normalisasiOrder(daftar: Order[]): Order[] {
  return daftar.map((item) => ({
    ...item,
    kendaraan: normalisasiKendaraan(item.kendaraan),
  }));
}

function buatSeed(): DatabaseState {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    orders: normalisasiOrder(ORDER_AWAL.map((item) => ({ ...item }))),
    mekanik: normalisasiMekanik(MEKANIK_AWAL.map((item) => ({ ...item }))),
    layanan: salinLayanan(LAYANAN_AWAL),
  };
}

function normalisasiState(mentah: Partial<DatabaseState>): DatabaseState {
  const seed = buatSeed();
  return {
    version: typeof mentah.version === "number" && mentah.version > 0 ? mentah.version : 1,
    updatedAt: typeof mentah.updatedAt === "string" ? mentah.updatedAt : seed.updatedAt,
    orders: Array.isArray(mentah.orders) ? normalisasiOrder(mentah.orders) : seed.orders,
    mekanik: Array.isArray(mentah.mekanik) ? normalisasiMekanik(mentah.mekanik) : seed.mekanik,
    layanan: Array.isArray(mentah.layanan) ? salinLayanan(mentah.layanan) : seed.layanan,
  };
}

function tidurSinkron(ms: number) {
  const buf = new SharedArrayBuffer(4);
  const view = new Int32Array(buf);
  Atomics.wait(view, 0, 0, ms);
}

function tulisAtomik(state: DatabaseState) {
  pastikanFolder();
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.${Math.random()
    .toString(36)
    .slice(2, 8)}.tmp`;
  writeFileSync(tmpPath, JSON.stringify(state, null, 2), "utf8");

  let percobaan = 0;
  while (true) {
    try {
      renameSync(tmpPath, DB_PATH);
      return;
    } catch (err) {
      percobaan += 1;
      const kode = (err as NodeJS.ErrnoException).code;
      if (percobaan >= 10 || (kode !== "EPERM" && kode !== "EBUSY" && kode !== "EACCES")) {
        try {
          unlinkSync(tmpPath);
        } catch {
          // abaikan error cleanup
        }
        throw err;
      }
      tidurSinkron(25);
    }
  }
}

function denganLock<T>(aksi: () => T): T {
  pastikanFolder();
  const batas = Date.now() + LOCK_TIMEOUT_MS;
  let fd: number | null = null;

  while (fd === null) {
    try {
      fd = openSync(LOCK_PATH, "wx");
    } catch (err) {
      const kode = (err as NodeJS.ErrnoException).code;
      if (kode !== "EEXIST") throw err;
      try {
        const info = statSync(LOCK_PATH);
        if (Date.now() - info.mtimeMs > LOCK_STALE_MS) {
          unlinkSync(LOCK_PATH);
          continue;
        }
      } catch {
        continue;
      }
      if (Date.now() > batas) {
        throw new Error("Database sedang sibuk, coba lagi sebentar.");
      }
      tidurSinkron(20);
    }
  }

  try {
    return aksi();
  } finally {
    try {
      closeSync(fd);
    } catch {
      // abaikan
    }
    try {
      unlinkSync(LOCK_PATH);
    } catch {
      // abaikan
    }
  }
}

function bacaMentah(): DatabaseState {
  pastikanFolder();
  try {
    const teks = readFileSync(DB_PATH, "utf8");
    return normalisasiState(JSON.parse(teks) as Partial<DatabaseState>);
  } catch (err) {
    const kode = (err as NodeJS.ErrnoException).code;
    if (kode === "ENOENT") {
      const seed = buatSeed();
      tulisAtomik(seed);
      return seed;
    }
    // Jika file sempat korup karena pembacaan bersamaan, coba seed ulang hanya bila benar-benar tidak valid.
    throw err;
  }
}

export function bacaDatabase(): DatabaseState {
  return denganLock(() => bacaMentah());
}

function ubahDatabase<T>(ubah: (state: DatabaseState) => { state: DatabaseState; hasil: T }): T {
  return denganLock(() => {
    const sekarang = bacaMentah();
    const { state, hasil } = ubah(sekarang);
    const berikut: DatabaseState = {
      ...state,
      version: sekarang.version + 1,
      updatedAt: new Date().toISOString(),
    };
    tulisAtomik(berikut);
    return hasil;
  });
}

export function buatOrderDb(orderBaru: Order): { order: Order; version: number } {
  return ubahDatabase((state) => {
    const order: Order = {
      ...orderBaru,
      kendaraan: normalisasiKendaraan(orderBaru.kendaraan),
    };
    const nextState: DatabaseState = {
      ...state,
      orders: [order, ...state.orders.filter((item) => item.id !== order.id)],
    };
    return {
      state: nextState,
      hasil: { order, version: state.version + 1 },
    };
  });
}

export type PatchOrderInput = {
  status?: StatusOrder;
  mekanikId?: string | null;
  diagnosa?: string;
  fotoBuktiUrl?: string;
  total?: number;
};

export function ubahOrderDb(
  idOrder: string,
  patch: PatchOrderInput,
): { order: Order; mekanik: Mekanik[]; version: number } | null {
  return ubahDatabase((state) => {
    const target = state.orders.find((item) => item.id === idOrder);
    if (!target) {
      return { state, hasil: null };
    }

    const mekanikLamaId = target.mekanikId;
    const mekanikBaruId =
      patch.mekanikId !== undefined ? patch.mekanikId : target.mekanikId;
    const statusBaru = patch.status ?? target.status;

    const orderBaru: Order = {
      ...target,
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.mekanikId !== undefined ? { mekanikId: patch.mekanikId } : {}),
      ...(patch.diagnosa !== undefined ? { diagnosa: patch.diagnosa } : {}),
      ...(patch.fotoBuktiUrl !== undefined ? { fotoBuktiUrl: patch.fotoBuktiUrl } : {}),
      ...(patch.total !== undefined
        ? { total: Math.max(0, Math.round(patch.total) || 0) }
        : {}),
    };

    let mekanikDaftar = state.mekanik;
    const selesaiAtauBatal = statusBaru === "selesai" || statusBaru === "dibatalkan";

    if (selesaiAtauBatal && mekanikBaruId) {
      mekanikDaftar = mekanikDaftar.map((m) =>
        m.id === mekanikBaruId ? { ...m, status: "siaga" as StatusMekanik } : m,
      );
    } else if (patch.mekanikId !== undefined) {
      mekanikDaftar = mekanikDaftar.map((m) => {
        if (mekanikBaruId && m.id === mekanikBaruId) {
          return { ...m, status: "sibuk" as StatusMekanik };
        }
        if (mekanikLamaId && m.id === mekanikLamaId && m.id !== mekanikBaruId) {
          return { ...m, status: "siaga" as StatusMekanik };
        }
        return m;
      });
    }

    const ordersBaru = state.orders.map((item) => (item.id === idOrder ? orderBaru : item));

    return {
      state: {
        ...state,
        orders: ordersBaru,
        mekanik: mekanikDaftar,
      },
      hasil: {
        order: orderBaru,
        mekanik: mekanikDaftar,
        version: state.version + 1,
      },
    };
  });
}

export type PatchMekanikInput = {
  status?: StatusMekanik;
  layananKendaraan?: KendaraanId[];
};

export function ubahMekanikDb(
  idMekanik: string,
  patch: PatchMekanikInput,
): { mekanik: Mekanik; version: number } | null {
  return ubahDatabase((state) => {
    const target = state.mekanik.find((item) => item.id === idMekanik);
    if (!target) {
      return { state, hasil: null };
    }

    let layananBaru = target.layananKendaraan;
    if (patch.layananKendaraan !== undefined) {
      const unik = Array.from(
        new Set(
          patch.layananKendaraan.filter(
            (k): k is KendaraanId => k === "mobil" || k === "motor",
          ),
        ),
      );
      if (unik.length > 0) {
        layananBaru = unik;
      }
    }

    const mekanikBaru: Mekanik = {
      ...target,
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      layananKendaraan: layananBaru,
    };

    return {
      state: {
        ...state,
        mekanik: state.mekanik.map((item) =>
          item.id === idMekanik ? mekanikBaru : item,
        ),
      },
      hasil: {
        mekanik: mekanikBaru,
        version: state.version + 1,
      },
    };
  });
}

export function simpanLayananDb(
  daftar: Layanan[],
): { layanan: Layanan[]; version: number } {
  return ubahDatabase((state) => {
    const bersih = salinLayanan(daftar).map((item) => ({
      ...item,
      tarifDasar: Math.max(0, Math.round(item.tarifDasar) || 0),
      jasaBiaya: Math.max(0, Math.round(item.jasaBiaya) || 0),
      skenarioTerburuk: Math.max(0, Math.round(item.skenarioTerburuk) || 0),
      motor: {
        tarifDasar: Math.max(0, Math.round(item.motor.tarifDasar) || 0),
        jasaBiaya: Math.max(0, Math.round(item.motor.jasaBiaya) || 0),
        skenarioTerburuk: Math.max(0, Math.round(item.motor.skenarioTerburuk) || 0),
      },
    }));

    return {
      state: {
        ...state,
        layanan: bersih,
      },
      hasil: {
        layanan: bersih,
        version: state.version + 1,
      },
    };
  });
}

export function resetDatabaseDb(): DatabaseState {
  return denganLock(() => {
    const seed = buatSeed();
    tulisAtomik(seed);
    return seed;
  });
}
