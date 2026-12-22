import type { Layanan, Mekanik, Order, StatusMekanik, StatusOrder } from "./bengkel";
import type { KendaraanId } from "./gejala";

export type DatabasePayload = {
  version: number;
  updatedAt: string;
  orders: Order[];
  mekanik: Mekanik[];
  layanan: Layanan[];
};

export type DatabaseCheckResult =
  | { unchanged: true; version: number }
  | ({ unchanged?: false } & DatabasePayload);

export async function muatDatabase(since?: number): Promise<DatabaseCheckResult> {
  const qs = since !== undefined ? `?since=${since}` : "";
  const res = await fetch(`/api/db${qs}`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Gagal memuat data dari database bersama.");
  }
  return (await res.json()) as DatabaseCheckResult;
}

export async function buatOrderApi(order: Order): Promise<{ order: Order; version: number }> {
  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
  if (!res.ok) {
    throw new Error("Gagal membuat order.");
  }
  return (await res.json()) as { order: Order; version: number };
}

export async function ubahOrderApi(
  idOrder: string,
  patch: {
    status?: StatusOrder;
    mekanikId?: string | null;
    diagnosa?: string;
    fotoBuktiUrl?: string;
    total?: number;
  },
): Promise<{ order: Order; mekanik: Mekanik[]; version: number }> {
  const res = await fetch(`/api/orders/${encodeURIComponent(idOrder)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    throw new Error("Gagal memperbarui order.");
  }
  return (await res.json()) as { order: Order; mekanik: Mekanik[]; version: number };
}

export async function ubahMekanikApi(
  idMekanik: string,
  patch: {
    status?: StatusMekanik;
    layananKendaraan?: KendaraanId[];
  },
): Promise<{ mekanik: Mekanik; version: number }> {
  const res = await fetch(`/api/mekanik/${encodeURIComponent(idMekanik)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    throw new Error("Gagal memperbarui data mekanik.");
  }
  return (await res.json()) as { mekanik: Mekanik; version: number };
}

export async function simpanLayananApi(
  layanan: Layanan[],
): Promise<{ layanan: Layanan[]; version: number }> {
  const res = await fetch("/api/layanan", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ layanan }),
  });
  if (!res.ok) {
    throw new Error("Gagal menyimpan tarif layanan.");
  }
  return (await res.json()) as { layanan: Layanan[]; version: number };
}
