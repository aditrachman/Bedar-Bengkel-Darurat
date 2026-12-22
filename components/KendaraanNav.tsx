"use client";

import type { KendaraanId } from "@/lib/gejala";

export type FilterKendaraan = KendaraanId | "semua";

function IkonMobil({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3.5 11.5 5 6.8a1.5 1.5 0 0 1 1.4-1h7.2a1.5 1.5 0 0 1 1.4 1l1.5 4.7" />
      <path d="M2.5 11.5h15a1 1 0 0 1 1 1v2.2a.8.8 0 0 1-.8.8h-1.2a.8.8 0 0 1-.8-.8V14h-11v.7a.8.8 0 0 1-.8.8H2.3a.8.8 0 0 1-.8-.8v-2.2a1 1 0 0 1 1-1Z" />
      <circle cx="5.5" cy="12" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="12" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IkonMotor({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="4.8" cy="13.5" r="2.6" />
      <circle cx="15.2" cy="13.5" r="2.6" />
      <path d="M4.8 13.5 7.5 8.5h4.2l1.6 2.5" />
      <path d="M11.7 8.5 13 6h2" />
      <path d="m10 8.5 1.6 5h3.6" />
    </svg>
  );
}

export function KendaraanNav<T extends FilterKendaraan>({
  nilai,
  onPilih,
  sertakanSemua = false,
  className = "",
}: {
  nilai: T;
  onPilih: (nilai: T) => void;
  sertakanSemua?: boolean;
  className?: string;
}) {
  const pilihan: { id: FilterKendaraan; label: string }[] = sertakanSemua
    ? [
        { id: "semua", label: "Semua" },
        { id: "mobil", label: "Mobil" },
        { id: "motor", label: "Motor" },
      ]
    : [
        { id: "mobil", label: "Mobil" },
        { id: "motor", label: "Motor" },
      ];

  return (
    <nav
      aria-label="Kategori kendaraan"
      className={`flex gap-1 rounded-2xl bg-white p-1 text-xs font-medium shadow-sm ring-1 ring-navy/5 ${className}`}
    >
      {pilihan.map((item) => {
        const aktif = item.id === nilai;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={aktif}
            onClick={() => onPilih(item.id as T)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 transition ${
              aktif
                ? "bg-orange/10 font-semibold text-navy ring-1 ring-orange"
                : "text-navy/55 hover:bg-cream/60 hover:text-navy"
            }`}
          >
            {item.id === "mobil" && (
              <IkonMobil className={`size-4 ${aktif ? "text-orange" : "opacity-75"}`} />
            )}
            {item.id === "motor" && (
              <IkonMotor className={`size-4 ${aktif ? "text-orange" : "opacity-75"}`} />
            )}
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
