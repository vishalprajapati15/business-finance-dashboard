import { redirect } from "next/navigation";
import { requirePageRole } from "@/lib/auth";

export default async function PartnerIndexPage() {
  await requirePageRole("partner");
  redirect("/partner/dashboard");
}
