import {
  buatSeedState,
  normalisasiDatabaseState,
  terapkanBuatOrder,
  terapkanSimpanLayanan,
  terapkanUbahMekanik,
  terapkanUbahOrder,
  type DatabaseState,
  type Layanan,
  type Mekanik,
  type Order,
  type PatchMekanikInput,
  type PatchOrderInput,
} from "./bengkel";

export type DatabasePayload = DatabaseState & {
  persistent?: boolean;
};

export type DatabaseCheckResult =
  | { unchanged: true; version: number; persistent?: boolean }
  | ({ unchanged?: false } & DatabasePayload);

const SNAPSHOT_KEY = "bengkel_db_snapshot";

function bacaSnapshotLokalJikaAda(): DatabaseState | null {
  if (typeof window === "undefined") return null;
  try {
    const mentah = window.localStorage.getItem(SNAPSHOT_KEY);
    if (!mentah) return null;
    return normalisasiDatabaseState(JSON.parse(mentah) as Partial<DatabaseState>);
  } catch {
    return null;
  }
}

function bacaAtauSeedSnapshotLokal(): DatabaseState {
  return bacaSnapshotLokalJikaAda() ?? buatSeedState();
}

function simpanSnapshotLokal(state: DatabaseState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(normalisasiDatabaseState(state)));
  } catch {
    // Abaikan bila localStorage penuh atau mode privat.
  }
}

async function pulihkanKeServer(state: DatabaseState): Promise<DatabasePayload> {
  try {
    const res = await fetch("/api/db", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aksi: "pulihkan", state }),
    });
    if (res.ok) {
      const data = (await res.json()) as DatabasePayload;
      if (data.persistent === false) {
        simpanSnapshotLokal(data);
      }
      return data;
    }
  } catch {
    // Jika server tidak terjangkau, tetap pakai snapshot lokal.
  }
  return { ...state, persistent: false };
}

export async function muatDatabase(since?: number): Promise<DatabaseCheckResult> {
  const qs = since !== undefined ? `?since=${since}` : "";
  try {
    const res = await fetch(`/api/db${qs}`, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as DatabaseCheckResult;
      if (data.unchanged) {
        if (data.persistent === false) {
          const lokal = bacaSnapshotLokalJikaAda();
          if (lokal && lokal.version > data.version && lokal.version !== since) {
            return await pulihkanKeServer(lokal);
          }
        }
        return data;
      }

      if (data.persistent === false) {
        const lokal = bacaSnapshotLokalJikaAda();
        if (data.version === 1 && lokal && lokal.version > 1) {
          return await pulihkanKeServer(lokal);
        }
        simpanSnapshotLokal(data);
      }
      return data;
    }
  } catch {
    // Jatuh ke cache localStorage bila server tidak terjangkau.
  }

  const lokal = bacaAtauSeedSnapshotLokal();
  if (since !== undefined && lokal.version === since) {
    return { unchanged: true, version: lokal.version, persistent: false };
  }
  return { ...lokal, persistent: false };
}

type DbMutationResponse<T> = T & {
  persistent?: boolean;
  db?: DatabaseState;
};

async function kirimMutasi<T>(
  body: Record<string, unknown>,
  fallbackLokal: () => T,
  pesanGagal: string,
): Promise<T> {
  try {
    let res = await fetch("/api/db", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    // Pada serverless ephemeral, instance baru bisa lupa order baru: pulihkan dari snapshot lokal lalu ulangi sekali.
    if (res.status === 404) {
      const lokal = bacaSnapshotLokalJikaAda();
      if (lokal && lokal.version > 1) {
        await pulihkanKeServer(lokal);
        res = await fetch("/api/db", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }
    }

    if (res.ok) {
      const hasil = (await res.json()) as DbMutationResponse<T>;
      if (hasil.persistent === false && hasil.db) {
        simpanSnapshotLokal(hasil.db);
      }
      return hasil;
    }

    if (res.status >= 400 && res.status < 500) {
      throw new Error(pesanGagal);
    }
  } catch (err) {
    if (err instanceof Error && err.message === pesanGagal) {
      throw err;
    }
    // Kesalahan jaringan atau 5xx: pakai fallback lokal agar aplikasi tetap berjalan.
  }

  return fallbackLokal();
}

export async function buatOrderApi(order: Order): Promise<{ order: Order; version: number }> {
  return kirimMutasi(
    { aksi: "buatOrder", order },
    () => {
      const hasil = terapkanBuatOrder(bacaAtauSeedSnapshotLokal(), order);
      simpanSnapshotLokal(hasil.state);
      return { order: hasil.order, version: hasil.version };
    },
    "Gagal membuat order.",
  );
}

export async function ubahOrderApi(
  idOrder: string,
  patch: PatchOrderInput,
): Promise<{ order: Order; mekanik: Mekanik[]; version: number }> {
  return kirimMutasi(
    { aksi: "ubahOrder", idOrder, patch },
    () => {
      const hasil = terapkanUbahOrder(bacaAtauSeedSnapshotLokal(), idOrder, patch);
      if (!hasil) {
        throw new Error("Gagal memperbarui order.");
      }
      simpanSnapshotLokal(hasil.state);
      return { order: hasil.order, mekanik: hasil.mekanik, version: hasil.version };
    },
    "Gagal memperbarui order.",
  );
}

export async function ubahMekanikApi(
  idMekanik: string,
  patch: PatchMekanikInput,
): Promise<{ mekanik: Mekanik; version: number }> {
  return kirimMutasi(
    { aksi: "ubahMekanik", idMekanik, patch },
    () => {
      const hasil = terapkanUbahMekanik(bacaAtauSeedSnapshotLokal(), idMekanik, patch);
      if (!hasil) {
        throw new Error("Gagal memperbarui data mekanik.");
      }
      simpanSnapshotLokal(hasil.state);
      return { mekanik: hasil.mekanik, version: hasil.version };
    },
    "Gagal memperbarui data mekanik.",
  );
}

export async function simpanLayananApi(
  layanan: Layanan[],
): Promise<{ layanan: Layanan[]; version: number }> {
  return kirimMutasi(
    { aksi: "simpanLayanan", layanan },
    () => {
      const hasil = terapkanSimpanLayanan(bacaAtauSeedSnapshotLokal(), layanan);
      simpanSnapshotLokal(hasil.state);
      return { layanan: hasil.layanan, version: hasil.version };
    },
    "Gagal menyimpan tarif layanan.",
  );
}
