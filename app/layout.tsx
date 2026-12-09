import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bengkel Darurat Berjalan",
  description:
    "Layanan perbaikan kendaraan darurat on-site: lapor gejala, lihat estimasi transparan, lalu pesan unit terdekat.",
};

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
