import Link from "next/link";

const PERAN = [
  { id: "pelanggan", href: "/", label: "Pelanggan" },
  { id: "mekanik", href: "/mekanik", label: "Mekanik" },
  { id: "bengkel", href: "/bengkel", label: "Bengkel" },
] as const;

export type PeranId = (typeof PERAN)[number]["id"];

export function PeranNav({ aktif }: { aktif: PeranId }) {
  return (
    <nav className="mx-5 mb-1 flex gap-1 rounded-xl bg-white p-1 text-xs font-medium ring-1 ring-navy/5">
      {PERAN.map((peran) => {
        const sedangAktif = peran.id === aktif;
        return (
          <Link
            key={peran.id}
            href={peran.href}
            aria-current={sedangAktif ? "page" : undefined}
            className={`flex-1 rounded-lg py-1.5 text-center transition ${
              sedangAktif
                ? "bg-navy text-white"
                : "text-navy/55 hover:bg-cream hover:text-navy"
            }`}
          >
            {peran.label}
          </Link>
        );
      })}
    </nav>
  );
}
