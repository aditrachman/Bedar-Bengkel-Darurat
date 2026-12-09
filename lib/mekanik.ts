export type OrderMasuk = {
  id: string;
  gejala: string;
  lokasi: string;
  jarakKm: number;
  etaMenit: number;
  fotoUrl?: string;
  waktu: string;
};

export const STATUS_SIAGA_KEY = "bengkel_mekanik_siaga";

export function ambilStatusSiaga(): boolean {
  if (typeof window === "undefined") return true;
  const v = localStorage.getItem(STATUS_SIAGA_KEY);
  return v !== "false";
}

export function simpanStatusSiaga(siaga: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STATUS_SIAGA_KEY, String(siaga));
}

export const ORDERS_CONTOH: OrderMasuk[] = [
  {
    id: "ORD-001",
    gejala: "Ban Bocor",
    lokasi: "Jl. Mayjen Bambang Soegeng, Magelang",
    jarakKm: 2.4,
    etaMenit: 12,
    fotoUrl: undefined,
    waktu: "08:42",
  },
  {
    id: "ORD-002",
    gejala: "Aki Soak",
    lokasi: "Jl. Sudirman No. 45, Magelang",
    jarakKm: 5.1,
    etaMenit: 18,
    fotoUrl: undefined,
    waktu: "08:45",
  },
];

export type ItemBiayaMekanik = { label: string; nilai: number };

export const JASA_DASAR = [
  { label: "Jasa tambal ban", nilai: 35_000 },
  { label: "Jasa setrum aki", nilai: 40_000 },
  { label: "Jasa cek overheat", nilai: 60_000 },
  { label: "Jasa cek kelistrikan", nilai: 45_000 },
];

export function totalBiaya(items: ItemBiayaMekanik[]) {
  return items.reduce((s, i) => s + i.nilai, 0);
}

export const DIAGNOSA_CONTOH = {
  ringkas: "Ban dalam sobek, katup rusak",
  catatan: "Foto temuan dari mekanik dilampirkan.",
  fotoUrl: undefined,
};