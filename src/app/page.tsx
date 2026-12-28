import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LandingPage } from "@/components/landing/landing-page";

export default async function RootPage() {
  const session = await getSession();
  if (session) redirect(`/${session.role}/dashboard`);

  return <LandingPage />;
}