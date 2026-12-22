import type { NextConfig } from "next";

const role = (process.env.NEXT_PUBLIC_APP_ROLE ?? process.env.APP_ROLE ?? "")
  .trim()
  .toLowerCase();

const distDir =
  role === "pelanggan" || role === "mekanik" || role === "bengkel"
    ? `.next-${role}`
    : ".next";

const nextConfig: NextConfig = {
  distDir,
};

export default nextConfig;
