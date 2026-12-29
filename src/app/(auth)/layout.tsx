import { redirect } from "next/navigation";
import { FiZap } from "react-icons/fi";
import { getSession } from "@/lib/auth";
import Image from "next/image";
import { FadeInView, PageTransition } from "@/components/shared/motion-primitives";
import { BrandName } from "@/components/shared/brand-name";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (session) redirect(`/${session.role}/dashboard`);

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-2">
      {/* Left Hero Brand Panel (Desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-outline/40 bg-surface/50 p-10 backdrop-blur-xl lg:flex xl:p-14">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/15 blur-[110px]" />
          <div className="absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-secondary/10 blur-[110px]" />
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-action text-on-primary-action shadow-glow">
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl shadow-glow">
              <Image
                src="/logo_full.png"
                alt="ByteBahi logo"
                width={40}
                height={40}
                priority
                className="h-full w-full scale-125 object-cover"
              />
            </div>
          </div>
          <div>
            <p className="font-title text-base font-semibold tracking-tight text-on-surface">
              <BrandName />
            </p>
            <p className="font-body text-xs text-muted-text">
              Business & User Management Dashboard
            </p>
          </div>
        </div>

        <FadeInView className="relative z-10 max-w-lg space-y-6">
          <div className="space-y-3">
            <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-label text-xs font-medium text-primary">
              All-in-One Shop Finance Platform
            </span>
            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-on-background">
              Run your business smarter with ByteBahi.
            </h1>
            <p className="font-body text-sm leading-relaxed text-muted-text">
              Track daily Cash & UPI collections, automate partner revenue
              shares, manage charges, and monitor
              shop expenses in one unified workspace.
            </p>
          </div>

          <div className="glass-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-label text-xs font-semibold uppercase tracking-wider text-muted-text">
                Live Settlement Snapshot
              </span>
              <span className="rounded-full border border-success/30 bg-success/15 px-2.5 py-0.5 font-mono text-xs font-medium text-success">
                Asia/Kolkata
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-md border border-outline/30 bg-surface-elevated/60 p-3">
                <p className="font-body text-xs text-muted-text">Net Revenue</p>
                <p className="mt-1 font-headline text-lg font-semibold text-on-surface tabular-nums">
                  ₹28,450
                </p>
              </div>
              <div className="rounded-md border border-outline/30 bg-surface-elevated/60 p-3">
                <p className="font-body text-xs text-muted-text">Net Cash</p>
                <p className="mt-1 font-headline text-lg font-semibold text-success tabular-nums">
                  ₹11,200
                </p>
              </div>
              <div className="rounded-md border border-outline/30 bg-surface-elevated/60 p-3">
                <p className="font-body text-xs text-muted-text">Net UPI</p>
                <p className="mt-1 font-headline text-lg font-semibold text-secondary tabular-nums">
                  ₹17,250
                </p>
              </div>
            </div>
            <svg
              viewBox="0 0 360 56"
              fill="none"
              className="h-12 w-full"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="bytebahiTrend" x1="0" y1="0" x2="360" y2="0">
                  <stop offset="0%" stopColor="#4576E8" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
              <path
                d="M8 46 C 65 40, 95 28, 150 30 C 205 32, 235 16, 290 18 C 318 19, 338 12, 352 10"
                stroke="url(#bytebahiTrend)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="218" cy="24" r="3.5" fill="#38BDF8" />
              <circle cx="352" cy="10" r="4" fill="#4576E8" />
            </svg>
          </div>
        </FadeInView>

        <div className="relative z-10 flex items-center justify-between text-xs text-muted-text">
          <span>© {new Date().getFullYear()} ByteBahi · Business & User Management Dashboard</span>
        </div>
      </aside>

      {/* Right Auth Form Column */}
      <div className="relative flex min-h-screen flex-col items-center justify-center p-4 sm:p-8">
        <div className="pointer-events-none fixed inset-0 overflow-hidden lg:hidden">
          <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-primary/20 blur-[120px]" />
          <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-secondary/20 blur-[120px]" />
        </div>

        {/* Mobile Brand Header */}
        <div className="relative z-10 mb-6 flex items-center gap-2.5 lg:hidden">
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg shadow-glow">
            <Image
              src="/logo_full.png"
              alt="ByteBahi logo"
              width={36}
              height={36}
              priority
              className="h-full w-full scale-125 object-cover"
            />
          </div>
          <div>
            <p className="font-title text-base font-semibold leading-tight text-on-surface">
              <BrandName />
            </p>
            <p className="font-body text-[11px] text-muted-text">
              Smart Business & User Management Dashboard
            </p>
          </div>
        </div>

        <PageTransition className="relative z-10 w-full max-w-md">{children}</PageTransition>
      </div>
    </div>
  );
}