import { requirePageRole } from "@/lib/auth";
import { getShopName } from "@/lib/get-shop";
import { DashboardShell } from "@/components/shared/dashboard-shell";

export default async function PartnerLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePageRole("partner");
  const shopName = await getShopName(session.shopId);

  return (
    <DashboardShell role="partner" name={session.name} shopName={shopName}>
      {children}
    </DashboardShell>
  );
}
