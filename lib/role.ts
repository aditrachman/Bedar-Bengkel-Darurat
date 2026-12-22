export type AppRole = "pelanggan" | "mekanik" | "bengkel";

export function ambilAppRole(): AppRole | null {
  const mentah = (process.env.NEXT_PUBLIC_APP_ROLE ?? process.env.APP_ROLE ?? "")
    .trim()
    .toLowerCase();
  if (mentah === "pelanggan" || mentah === "mekanik" || mentah === "bengkel") {
    return mentah;
  }
  return null;
}

export const ROLE_PORTS: Record<AppRole, number> = {
  pelanggan: 3000,
  mekanik: 3001,
  bengkel: 3002,
};

export const ROLE_URLS: Record<AppRole, string> = {
  pelanggan: `http://localhost:${ROLE_PORTS.pelanggan}`,
  mekanik: `http://localhost:${ROLE_PORTS.mekanik}`,
  bengkel: `http://localhost:${ROLE_PORTS.bengkel}`,
};
