import { redirect } from "next/navigation";
import { BengkelApp } from "@/components/BengkelApp";
import { ambilAppRole } from "@/lib/role";

export const dynamic = "force-dynamic";

export default function BengkelPage() {
  const role = ambilAppRole();
  if (role !== null) {
    redirect("/");
  }
  return <BengkelApp showPeranNav />;
}
