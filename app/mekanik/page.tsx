import type { Metadata } from "next";
import { MekanikApp } from "@/components/MekanikApp";

export const metadata: Metadata = {
  title: "Bengkel Darurat — Mekanik",
};

export default function MekanikPage() {
  return <MekanikApp />;
}
