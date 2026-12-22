import { redirect } from "next/navigation";
import { MekanikApp } from "@/components/MekanikApp";
import { ambilAppRole } from "@/lib/role";

export const dynamic = "force-dynamic";

export default function MekanikPage() {
  const role = ambilAppRole();
  if (role !== null) {
    redirect("/");
  }
  return <MekanikApp showPeranNav />;
}
