import type { Metadata } from "next";
import { BengkelApp } from "@/components/BengkelApp";

export const metadata: Metadata = {
  title: "Bengkel Darurat — Dashboard Bengkel",
};

export default function BengkelPage() {
  return <BengkelApp />;
}
