import { redirect } from "next/navigation";
import { requirePageRole } from "@/lib/auth";

export default async function OwnerIndexPage() {
  await requirePageRole("owner");
  redirect("/owner/dashboard");
}
