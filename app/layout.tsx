import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { ambilAppRole } from "@/lib/role";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const role = ambilAppRole();
  const title =
    role === "pelanggan"
      ? "Bengkel Darurat — Pelanggan"
      : role === "mekanik"
        ? "Bengkel Darurat — Mekanik"
        : role === "bengkel"
          ? "Bengkel Darurat — Dashboard Bengkel"
          : "Bengkel Darurat Berjalan";

  return {
    title,
    description:
      "Layanan perbaikan kendaraan darurat on-site: lapor gejala, lihat estimasi transparan, lalu pesan unit terdekat.",
  };
}

export const viewport: Viewport = {
  themeColor: "#10203c",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${geistSans.variable} antialiased`}>{children}</body>
    </html>
  );
}
