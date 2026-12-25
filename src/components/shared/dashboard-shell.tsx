"use client";
import Image from "next/image";
import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FiMenu, FiLogOut, FiZap } from "react-icons/fi";
import { toast } from "sonner";
import { NAV_CONFIG, ROLE_LABEL } from "./nav-config";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/models/User";

interface DashboardShellProps {
  role: UserRole;
  name: string;
  shopName?: string;
  children: React.ReactNode;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getIndiaDateLabel(): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date());
  } catch {
    return new Date().toLocaleDateString("en-GB");
  }
}

function NavLinks({
  role,
  onNavigate,
}: {
  role: UserRole;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1" aria-label={`${ROLE_LABEL[role]} navigation`}>
      {NAV_CONFIG[role].map((item) => {
        const active = pathname?.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "stitch-nav-link flex items-center gap-3 rounded-md px-3 py-2.5 font-label text-sm font-medium",
              active
                ? "stitch-nav-active text-on-primary-action"
                : "text-muted-text hover:bg-surface-elevated/85 hover:text-on-surface"
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({
  role,
  name,
  shopName,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const activeTitle = useMemo(() => {
    const match = NAV_CONFIG[role].find((item) =>
      pathname?.startsWith(item.href)
    );
    return match ? match.label : `${ROLE_LABEL[role]} Dashboard`;
  }, [pathname, role]);

  const todayLabel = useMemo(() => getIndiaDateLabel(), []);
  const initials = useMemo(() => getInitials(name), [name]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Logged out successfully.");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-outline/40 bg-surface/60 backdrop-blur-xl">
        <div className="flex items-center gap-3 border-b border-outline/30 px-5 py-5">
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg shadow-glow">
            <Image
              src="/logo_full.png"
              alt="BizManage logo"
              width={36}
              height={36}
              priority
              className="h-full w-full scale-125 object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-title text-sm font-semibold text-on-surface">
              {shopName ?? "BizManage"}
            </p>
            <p className="font-body text-xs text-muted-text">
              {ROLE_LABEL[role]} panel
            </p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-3 scrollbar-thin">
          <NavLinks role={role} />
        </div>
        <div className="border-t border-outline/40 p-3">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted-text hover:text-on-surface"
            onClick={handleLogout}
          >
            <FiLogOut className="h-4 w-4" />
            Log out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:ml-64">
        {/* Sticky Translucent Topbar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-outline/40 bg-background/80 px-3 py-3 backdrop-blur-xl sm:px-4 md:px-5 lg:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden">
                  <FiMenu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent className="flex flex-col border-outline/40 bg-surface/95 backdrop-blur-xl">
                <div className="mb-6 flex items-center gap-3 border-b border-outline/30 px-1 pb-4 pt-2">
                  <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg shadow-glow">
                    <Image
                      src="/logo_full.png"
                      alt="BizManage logo"
                      width={36}
                      height={36}
                      priority
                      className="h-full w-full scale-125 object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-title text-sm font-semibold text-on-surface">
                      {shopName ?? "BizManage"}
                    </p>
                    <p className="font-body text-xs text-muted-text">
                      {ROLE_LABEL[role]} panel
                    </p>
                  </div>
                </div>
                <NavLinks role={role} onNavigate={() => setMobileOpen(false)} />
                <div className="mt-auto border-t border-outline/40 pt-4">
                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-3 text-muted-text hover:text-on-surface"
                    onClick={handleLogout}
                  >
                    <FiLogOut className="h-4 w-4" />
                    Log out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
            <span className="max-w-[180px] truncate font-title text-sm font-semibold text-on-surface sm:max-w-none md:text-base">
              {activeTitle}
            </span>
            <span className="hidden rounded-full bg-surface-elevated px-2.5 py-0.5 font-mono text-xs font-medium text-muted-text sm:inline-flex">
              {todayLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="default" className="hidden sm:inline-flex">
              {ROLE_LABEL[role]}
            </Badge>
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-outline/40 bg-surface-elevated font-label text-xs font-semibold text-on-surface">
                {initials}
              </div>
              <p className="hidden font-label text-sm font-medium leading-tight text-on-surface sm:block">
                {name}
              </p>
            </div>
          </div>
        </header>

        <motion.main
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
          className="mx-auto w-full max-w-[1440px] p-3 sm:p-4 md:p-5 lg:p-6"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
