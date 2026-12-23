import type { Metadata } from "next";
import { PelangganApp } from "@/components/PelangganApp";

export const metadata: Metadata = {
  title: "Bengkel Darurat — Pelanggan",
};

export default function PelangganPage() {
  return <PelangganApp />;
}
