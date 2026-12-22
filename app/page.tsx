import { BengkelApp } from "@/components/BengkelApp";
import { MekanikApp } from "@/components/MekanikApp";
import { PelangganApp } from "@/components/PelangganApp";
import { ambilAppRole } from "@/lib/role";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const role = ambilAppRole();

  if (role === "mekanik") {
    return <MekanikApp showPeranNav={false} />;
  }

  if (role === "bengkel") {
    return <BengkelApp showPeranNav={false} />;
  }

  if (role === "pelanggan") {
    return <PelangganApp showPeranNav={false} />;
  }

  // Mode gabungan (tanpa NEXT_PUBLIC_APP_ROLE): tetap bisa akses ketiga peran via PeranNav.
  return <PelangganApp showPeranNav />;
}
