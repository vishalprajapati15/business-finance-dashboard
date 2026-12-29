"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { FiMenu, FiX, FiLogIn, FiUserPlus } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { NAV_LINKS } from "@/data/landing-data";
import { SMOOTH_EASE } from "@/components/shared/motion-primitives"
import { BrandName } from "@/components/shared/brand-name";

export function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: SMOOTH_EASE }}
      className="sticky top-0 z-50 border-b border-outline/40 bg-background/80 backdrop-blur-xl"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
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
          <div className="leading-tight">
            <p className="font-title text-base font-bold tracking-tight text-on-surface">
              <BrandName />
            </p>
            <p className="hidden font-body text-[10px] uppercase tracking-wider text-muted-text sm:block">
              Smart Business Ledger
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="font-label text-sm text-muted-text transition-colors hover:text-on-surface"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Button variant="outline" size="sm" asChild>
            <Link href="/login">
              <FiLogIn className="h-4 w-4" />
              <span>Login</span>
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/register">
              <FiUserPlus className="h-4 w-4" />
              <span>Register</span>
            </Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-outline/40 bg-surface-elevated/80 text-on-surface md:hidden"
        >
          {mobileOpen ? <FiX className="h-5 w-5" /> : <FiMenu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: SMOOTH_EASE }}
            className="overflow-hidden border-t border-outline/40 bg-surface/95 backdrop-blur-xl md:hidden"
          >
            <div className="px-4 py-4">
              <nav className="flex flex-col gap-2">
                {NAV_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-md px-3 py-2 font-label text-sm text-muted-text transition-colors hover:bg-surface-elevated hover:text-on-surface"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-outline/30 pt-4">
                <Button variant="outline" asChild>
                  <Link href="/login" onClick={() => setMobileOpen(false)}>
                    <FiLogIn className="h-4 w-4" />
                    <span>Login</span>
                  </Link>
                </Button>
                <Button asChild>
                  <Link href="/register" onClick={() => setMobileOpen(false)}>
                    <FiUserPlus className="h-4 w-4" />
                    <span>Register</span>
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}