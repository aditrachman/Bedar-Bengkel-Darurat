export type GejalaId = "ban-bocor" | "aki-soak" | "overheat" | "kelistrikan";

export type Gejala = {
  id: GejalaId;
  label: string;
  detail: string;
  jasa: string;
  jasaBiaya: number;
  skenarioTerburuk: number;
};

export const TARIF_DASAR = 50_000;

export const GEJALA: Gejala[] = [
  {
    id: "ban-bocor",
    label: "Ban Bocor",
    detail: "Kempes atau tertusuk",
    jasa: "Jasa tambal ban",
    jasaBiaya: 35_000,
    skenarioTerburuk: 450_000,
  },
  {
    id: "aki-soak",
    label: "Aki Soak",
    detail: "Mesin tidak mau hidup",
    jasa: "Jasa setrum dan cek aki",
    jasaBiaya: 40_000,
    skenarioTerburuk: 650_000,
  },
  {
    id: "overheat",
    label: "Overheat",
    detail: "Mesin panas, uap keluar",
    jasa: "Jasa cek sistem pendingin",
    jasaBiaya: 60_000,
    skenarioTerburuk: 800_000,
  },
  {
    id: "kelistrikan",
    label: "Kelistrikan",
    detail: "Lampu, klakson, sekring",
    jasa: "Jasa cek kelistrikan",
    jasaBiaya: 45_000,
    skenarioTerburuk: 500_000,
  },
];

// Data contoh untuk MVP, belum terhubung ke data armada sungguhan.
export const UNIT_TERDEKAT = {
  kode: "B-03",
  mekanik: "Budi",
  plat: "AA 1234 XX",
  jarakKm: 2.4,
  etaMenit: 12,
};

export const LOKASI = "Jl. Mayjen Bambang Soegeng, Magelang";

export function hitungEstimasi(id: GejalaId) {
  const gejala = GEJALA.find((item) => item.id === id);
  if (!gejala) throw new Error(`gejala tidak dikenal: ${id}`);
  return {
    tarifDasar: TARIF_DASAR,
    jasa: gejala.jasa,
    jasaBiaya: gejala.jasaBiaya,
    perkiraan: TARIF_DASAR + gejala.jasaBiaya,
    skenarioTerburuk: gejala.skenarioTerburuk,
  };
}

export function validasiFoto(file: { type: string; size: number }): string | null {
  if (!file.type.startsWith("image/")) return "File harus berupa gambar (JPG atau PNG).";
  if (file.size > 5 * 1024 * 1024) return "Ukuran foto maksimal 5 MB.";
  return null;
}

export function rupiah(nilai: number) {
  return `Rp ${nilai.toLocaleString("id-ID")}`;
}
