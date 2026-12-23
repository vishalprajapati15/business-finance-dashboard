import { requirePageRole } from "@/lib/auth";
import { getShopName } from "@/lib/get-shop";
import { DashboardShell } from "@/components/shared/dashboard-shell";

export default async function WorkerLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePageRole("worker");
  const shopName = await getShopName(session.shopId);

  return (
    <DashboardShell role="worker" name={session.name} shopName={shopName}>
      {children}
    </DashboardShell>
  );
}
