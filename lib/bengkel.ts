import type { GejalaId, KendaraanId, TarifKendaraan } from "./gejala";

const KENDARAAN_LIST: KendaraanId[] = ["mobil", "motor"];

const LABEL_KENDARAAN_LOKAL: Record<KendaraanId, string> = {
  mobil: "Mobil",
  motor: "Motor",
};

function normalisasiKendaraanLokal(nilai: unknown): KendaraanId {
  return nilai === "motor" ? "motor" : "mobil";
}

export type StatusOrder = "baru" | "diterima" | "dikerjakan" | "selesai" | "dibatalkan";

export type StatusMekanik = "siaga" | "sibuk" | "off";

export type Order = {
  id: string;
  pelanggan: string;
  kendaraan: KendaraanId;
  gejalaId: GejalaId;
  lokasi: string;
  jarakKm: number;
  etaMenit: number;
  status: StatusOrder;
  mekanikId: string | null;
  total: number;
  waktu: string;
  fotoUrl?: string;
  diagnosa?: string;
  fotoBuktiUrl?: string;
};

export type Mekanik = {
  id: string;
  nama: string;
  unitKode: string;
  plat: string;
  status: StatusMekanik;
  layananKendaraan: KendaraanId[];
};

export type Layanan = {
  id: GejalaId;
  label: string;
  detail: string;
  tarifDasar: number;
  jasa: string;
  jasaBiaya: number;
  skenarioTerburuk: number;
  motor: TarifKendaraan;
};

export type Ringkasan = {
  masuk: number;
  dikerjakan: number;
  selesai: number;
  pendapatan: number;
};

export const KUNCI_BENGKEL = {
  order: "bengkel_orders",
  mekanik: "bengkel_mekanik",
  layanan: "bengkel_layanan",
  orderPelanggan: "bengkel_order_pelanggan",
} as const;

// Data contoh MVP. Nilai layanan disamakan dengan lib/gejala.ts supaya
// estimasi sisi pelanggan tetap konsisten saat pertama kali dibuka.
export const LAYANAN_AWAL: Layanan[] = [
  {
    id: "ban-bocor",
    label: "Ban Bocor",
    detail: "Kempes atau tertusuk",
    tarifDasar: 50_000,
    jasa: "Jasa tambal ban",
    jasaBiaya: 35_000,
    skenarioTerburuk: 450_000,
    motor: {
      tarifDasar: 25_000,
      jasaBiaya: 20_000,
      skenarioTerburuk: 150_000,
    },
  },
  {
    id: "aki-soak",
    label: "Aki Soak",
    detail: "Mesin tidak mau hidup",
    tarifDasar: 50_000,
    jasa: "Jasa setrum dan cek aki",
    jasaBiaya: 40_000,
    skenarioTerburuk: 650_000,
    motor: {
      tarifDasar: 25_000,
      jasaBiaya: 25_000,
      skenarioTerburuk: 300_000,
    },
  },
  {
    id: "overheat",
    label: "Overheat",
    detail: "Mesin panas, uap keluar",
    tarifDasar: 50_000,
    jasa: "Jasa cek sistem pendingin",
    jasaBiaya: 60_000,
    skenarioTerburuk: 800_000,
    motor: {
      tarifDasar: 25_000,
      jasaBiaya: 35_000,
      skenarioTerburuk: 350_000,
    },
  },
  {
    id: "kelistrikan",
    label: "Kelistrikan",
    detail: "Lampu, klakson, sekring",
    tarifDasar: 50_000,
    jasa: "Jasa cek kelistrikan",
    jasaBiaya: 45_000,
    skenarioTerburuk: 500_000,
    motor: {
      tarifDasar: 25_000,
      jasaBiaya: 25_000,
      skenarioTerburuk: 250_000,
    },
  },
];

export const MEKANIK_AWAL: Mekanik[] = [
  {
    id: "M-01",
    nama: "Budi",
    unitKode: "B-03",
    plat: "AA 1234 XX",
    status: "siaga",
    layananKendaraan: ["mobil", "motor"],
  },
  {
    id: "M-02",
    nama: "Sari",
    unitKode: "B-01",
    plat: "AA 5678 YY",
    status: "sibuk",
    layananKendaraan: ["mobil"],
  },
  {
    id: "M-03",
    nama: "Joko",
    unitKode: "B-02",
    plat: "AA 9012 ZZ",
    status: "off",
    layananKendaraan: ["motor"],
  },
];

export const ORDER_AWAL: Order[] = [
  {
    id: "ORD-001",
    pelanggan: "Rina",
    kendaraan: "mobil",
    gejalaId: "ban-bocor",
    lokasi: "Jl. Mayjen Bambang Soegeng, Magelang",
    jarakKm: 2.4,
    etaMenit: 12,
    status: "baru",
    mekanikId: null,
    total: 85_000,
    waktu: "08:42",
  },
  {
    id: "ORD-002",
    pelanggan: "Dimas",
    kendaraan: "motor",
    gejalaId: "aki-soak",
    lokasi: "Jl. Sudirman No. 45, Magelang",
    jarakKm: 5.1,
    etaMenit: 18,
    status: "baru",
    mekanikId: null,
    total: 50_000,
    waktu: "08:45",
  },
  {
    id: "ORD-003",
    pelanggan: "Sari",
    kendaraan: "mobil",
    gejalaId: "overheat",
    lokasi: "Jl. Tidar No. 12, Magelang",
    jarakKm: 3.2,
    etaMenit: 15,
    status: "dikerjakan",
    mekanikId: "M-02",
    total: 110_000,
    waktu: "08:10",
    diagnosa: "Selang radiator bocor, perlu diganti.",
  },
  {
    id: "ORD-004",
    pelanggan: "Bayu",
    kendaraan: "mobil",
    gejalaId: "kelistrikan",
    lokasi: "Jl. A. Yani No. 8, Magelang",
    jarakKm: 1.8,
    etaMenit: 9,
    status: "selesai",
    mekanikId: "M-01",
    total: 95_000,
    waktu: "07:25",
    diagnosa: "Sekring putus, sudah diganti.",
  },
];

function bacaJSON<T>(kunci: string, cadangan: T): T {
  if (typeof window === "undefined") return cadangan;
  try {
    const mentah = window.localStorage.getItem(kunci);
    if (!mentah) return cadangan;
    return JSON.parse(mentah) as T;
  } catch {
    return cadangan;
  }
}

function tulisJSON<T>(kunci: string, nilai: T) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    // Penyimpanan penuh atau mode privat: abaikan, data tetap jalan di memori.
  }
}

function salinOrder(daftar: Order[]): Order[] {
  return daftar.map((item) => ({
    ...item,
    kendaraan: normalisasiKendaraanLokal(item.kendaraan),
  }));
}

function normalisasiLayananKendaraan(nilai: unknown): KendaraanId[] {
  if (!Array.isArray(nilai)) return ["mobil", "motor"];
  const sah = nilai.filter((item): item is KendaraanId => item === "mobil" || item === "motor");
  const unik = Array.from(new Set(sah));
  return unik.length > 0 ? unik : ["mobil", "motor"];
}

function salinMekanik(daftar: Mekanik[]): Mekanik[] {
  return daftar.map((item) => ({
    ...item,
    layananKendaraan: normalisasiLayananKendaraan(item.layananKendaraan),
  }));
}

export function salinLayanan(daftar: Layanan[]): Layanan[] {
  return daftar.map((item) => {
    const bawaan = LAYANAN_AWAL.find((awal) => awal.id === item.id);
    return {
      ...item,
      motor: item.motor
        ? {
            tarifDasar: Number(item.motor.tarifDasar) || 0,
            jasaBiaya: Number(item.motor.jasaBiaya) || 0,
            skenarioTerburuk: Number(item.motor.skenarioTerburuk) || 0,
          }
        : bawaan
          ? { ...bawaan.motor }
          : {
              tarifDasar: 25_000,
              jasaBiaya: item.jasaBiaya,
              skenarioTerburuk: item.skenarioTerburuk,
            },
    };
  });
}

export function ambilOrder(): Order[] {
  const daftar = bacaJSON(KUNCI_BENGKEL.order, salinOrder(ORDER_AWAL));
  return salinOrder(daftar);
}

export function simpanOrder(daftar: Order[]) {
  tulisJSON(KUNCI_BENGKEL.order, daftar);
}

export function ambilMekanik(): Mekanik[] {
  const daftar = bacaJSON(KUNCI_BENGKEL.mekanik, salinMekanik(MEKANIK_AWAL));
  return salinMekanik(daftar);
}

export function simpanMekanik(daftar: Mekanik[]) {
  tulisJSON(KUNCI_BENGKEL.mekanik, daftar);
}

export function ambilLayanan(): Layanan[] {
  const daftar = bacaJSON(KUNCI_BENGKEL.layanan, salinLayanan(LAYANAN_AWAL));
  return salinLayanan(daftar);
}

export function simpanLayanan(daftar: Layanan[]) {
  tulisJSON(KUNCI_BENGKEL.layanan, daftar);
}

export function ambilIdOrderPelanggan(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(KUNCI_BENGKEL.orderPelanggan);
  } catch {
    return null;
  }
}

export function simpanIdOrderPelanggan(id: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KUNCI_BENGKEL.orderPelanggan, id);
  } catch {
    // abaikan bila penyimpanan tidak tersedia
  }
}

export function hapusIdOrderPelanggan() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KUNCI_BENGKEL.orderPelanggan);
  } catch {
    // abaikan
  }
}

export function cariOrder(daftar: Order[], id: string | null): Order | null {
  if (!id) return null;
  return daftar.find((item) => item.id === id) ?? null;
}

export function layananUntuk(id: GejalaId, daftar: Layanan[] = LAYANAN_AWAL): Layanan | undefined {
  return daftar.find((item) => item.id === id);
}

export function hitungEstimasiDariLayanan(
  id: GejalaId,
  daftar: Layanan[] = LAYANAN_AWAL,
  kendaraan: KendaraanId = "mobil",
) {
  const layanan = layananUntuk(id, daftar);
  if (!layanan) throw new Error(`gejala tidak dikenal: ${id}`);
  const tarif =
    kendaraan === "motor"
      ? layanan.motor
      : {
          tarifDasar: layanan.tarifDasar,
          jasaBiaya: layanan.jasaBiaya,
          skenarioTerburuk: layanan.skenarioTerburuk,
        };
  return {
    kendaraan,
    tarifDasar: tarif.tarifDasar,
    jasa: layanan.jasa,
    jasaBiaya: tarif.jasaBiaya,
    perkiraan: tarif.tarifDasar + tarif.jasaBiaya,
    skenarioTerburuk: tarif.skenarioTerburuk,
  };
}

export function bisaTanganiKendaraan(mekanik: Mekanik, kendaraan: KendaraanId): boolean {
  return mekanik.layananKendaraan.includes(kendaraan);
}

export function labelLayananKendaraan(layanan: KendaraanId[]): string {
  const adaMobil = layanan.includes("mobil");
  const adaMotor = layanan.includes("motor");
  if (adaMobil && adaMotor) return "Mobil & Motor";
  if (adaMotor) return "Motor";
  return "Mobil";
}

export function filterOrder(daftar: Order[], status: StatusOrder | "semua"): Order[] {
  return status === "semua" ? daftar : daftar.filter((item) => item.status === status);
}

export function filterOrderByKendaraan(
  daftar: Order[],
  kendaraan: KendaraanId | "semua",
): Order[] {
  return kendaraan === "semua" ? daftar : daftar.filter((item) => item.kendaraan === kendaraan);
}

export function filterMekanikByKendaraan(
  daftar: Mekanik[],
  kendaraan: KendaraanId | "semua",
): Mekanik[] {
  return kendaraan === "semua"
    ? daftar
    : daftar.filter((item) => bisaTanganiKendaraan(item, kendaraan));
}

export function totalPendapatan(daftar: Order[]): number {
  return daftar
    .filter((item) => item.status === "selesai")
    .reduce((jumlah, item) => jumlah + item.total, 0);
}

export function ringkasanOrder(daftar: Order[]): Ringkasan {
  let masuk = 0;
  let dikerjakan = 0;
  let selesai = 0;

  for (const item of daftar) {
    if (item.status === "baru") masuk += 1;
    else if (item.status === "diterima" || item.status === "dikerjakan") dikerjakan += 1;
    else if (item.status === "selesai") selesai += 1;
  }

  return { masuk, dikerjakan, selesai, pendapatan: totalPendapatan(daftar) };
}

export function rekapPerGejala(daftar: Order[], layanan: Layanan[] = LAYANAN_AWAL) {
  return layanan.map((item) => ({
    id: item.id,
    label: item.label,
    jumlah: daftar.filter((order) => order.gejalaId === item.id).length,
  }));
}

export function rekapPerKendaraan(daftar: Order[]) {
  return KENDARAAN_LIST.map((id) => {
    const orders = daftar.filter((order) => order.kendaraan === id);
    return {
      id,
      label: LABEL_KENDARAAN_LOKAL[id],
      jumlah: orders.length,
      pendapatan: totalPendapatan(orders),
    };
  });
}

export const LABEL_STATUS_ORDER: Record<StatusOrder, string> = {
  baru: "Order Baru",
  diterima: "Diterima",
  dikerjakan: "Dikerjakan",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

export const LABEL_STATUS_MEKANIK: Record<StatusMekanik, string> = {
  siaga: "Siaga",
  sibuk: "Sibuk",
  off: "Off",
};

export function rupiahSingkat(nilai: number) {
  if (nilai >= 1_000_000) return `Rp ${(nilai / 1_000_000).toFixed(1).replace(".0", "")} jt`;
  if (nilai >= 1_000) return `Rp ${(nilai / 1_000).toFixed(0)} rb`;
  return `Rp ${nilai}`;
}

export type DatabaseState = {
  version: number;
  updatedAt: string;
  orders: Order[];
  mekanik: Mekanik[];
  layanan: Layanan[];
};

export type PatchOrderInput = {
  status?: StatusOrder;
  mekanikId?: string | null;
  diagnosa?: string;
  fotoBuktiUrl?: string;
  total?: number;
};

export type PatchMekanikInput = {
  status?: StatusMekanik;
  layananKendaraan?: KendaraanId[];
};

export function buatSeedState(): DatabaseState {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    orders: salinOrder(ORDER_AWAL),
    mekanik: salinMekanik(MEKANIK_AWAL),
    layanan: salinLayanan(LAYANAN_AWAL),
  };
}

export function normalisasiDatabaseState(mentah: Partial<DatabaseState>): DatabaseState {
  const seed = buatSeedState();
  return {
    version: typeof mentah.version === "number" && mentah.version > 0 ? mentah.version : 1,
    updatedAt: typeof mentah.updatedAt === "string" ? mentah.updatedAt : seed.updatedAt,
    orders: Array.isArray(mentah.orders) ? salinOrder(mentah.orders) : seed.orders,
    mekanik: Array.isArray(mentah.mekanik) ? salinMekanik(mentah.mekanik) : seed.mekanik,
    layanan: Array.isArray(mentah.layanan) ? salinLayanan(mentah.layanan) : seed.layanan,
  };
}

function majukanVersi(state: DatabaseState, perubahan: Partial<DatabaseState>): DatabaseState {
  return {
    ...state,
    ...perubahan,
    version: state.version + 1,
    updatedAt: new Date().toISOString(),
  };
}

export function terapkanBuatOrder(
  state: DatabaseState,
  orderBaru: Order,
): { state: DatabaseState; order: Order; version: number } {
  const order: Order = {
    ...orderBaru,
    kendaraan: normalisasiKendaraanLokal(orderBaru.kendaraan),
  };
  const nextState = majukanVersi(state, {
    orders: [order, ...state.orders.filter((item) => item.id !== order.id)],
  });
  return { state: nextState, order, version: nextState.version };
}

export function terapkanUbahOrder(
  state: DatabaseState,
  idOrder: string,
  patch: PatchOrderInput,
): { state: DatabaseState; order: Order; mekanik: Mekanik[]; version: number } | null {
  const target = state.orders.find((item) => item.id === idOrder);
  if (!target) return null;

  const mekanikLamaId = target.mekanikId;
  const mekanikBaruId = patch.mekanikId !== undefined ? patch.mekanikId : target.mekanikId;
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

  const nextState = majukanVersi(state, {
    orders: state.orders.map((item) => (item.id === idOrder ? orderBaru : item)),
    mekanik: mekanikDaftar,
  });

  return {
    state: nextState,
    order: orderBaru,
    mekanik: mekanikDaftar,
    version: nextState.version,
  };
}

export function terapkanUbahMekanik(
  state: DatabaseState,
  idMekanik: string,
  patch: PatchMekanikInput,
): { state: DatabaseState; mekanik: Mekanik; version: number } | null {
  const target = state.mekanik.find((item) => item.id === idMekanik);
  if (!target) return null;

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

  const nextState = majukanVersi(state, {
    mekanik: state.mekanik.map((item) => (item.id === idMekanik ? mekanikBaru : item)),
  });

  return {
    state: nextState,
    mekanik: mekanikBaru,
    version: nextState.version,
  };
}

export function terapkanSimpanLayanan(
  state: DatabaseState,
  daftar: Layanan[],
): { state: DatabaseState; layanan: Layanan[]; version: number } {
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

  const nextState = majukanVersi(state, { layanan: bersih });
  return { state: nextState, layanan: bersih, version: nextState.version };
}
