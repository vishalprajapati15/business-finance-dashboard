import { redirect } from "next/navigation";
import { requirePageRole } from "@/lib/auth";

export default async function WorkerIndexPage() {
  await requirePageRole("worker");
  redirect("/worker/dashboard");
}
