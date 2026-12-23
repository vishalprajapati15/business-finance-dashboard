import { requirePageRole } from "@/lib/auth";
import { getShopName } from "@/lib/get-shop";
import { DashboardShell } from "@/components/shared/dashboard-shell";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePageRole("owner");
  const shopName = await getShopName(session.shopId);

  return (
    <DashboardShell role="owner" name={session.name} shopName={shopName}>
      {children}
    </DashboardShell>
  );
}
