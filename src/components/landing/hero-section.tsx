"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  FiArrowRight,
  FiCheckCircle,
  FiLogIn,
  FiTrendingUp,
} from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { HERO_HIGHLIGHTS } from "@/data/landing-data";
import {
  SMOOTH_EASE,
  StaggerContainer,
  StaggerItem,
  VIEWPORT_CONFIG,
} from "@/components/shared/motion-primitives"

const BAR_DATA = [
  { month: "Apr", height: "42%" },
  { month: "May", height: "58%" },
  { month: "Jun", height: "51%" },
  { month: "Jul", height: "72%" },
  { month: "Aug", height: "66%" },
  { month: "Sep", height: "88%" },
];
import { BrandName } from "@/components/shared/brand-name";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-20">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 h-80 w-80 rounded-full bg-primary/15 blur-[120px]" />
        <div className="absolute right-0 top-24 h-80 w-80 rounded-full bg-secondary/10 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05, ease: SMOOTH_EASE }}
            className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 font-label text-xs font-medium text-primary"
          >
            <FiTrendingUp className="h-3.5 w-3.5" />
            Built for Digital Service Centers &amp; Shops
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease: SMOOTH_EASE }}
            className="mt-5 font-display text-4xl font-bold leading-tight tracking-tight text-on-background sm:text-5xl lg:text-6xl"
          >
            Run your whole shop&apos;s{" "}
            <span className="bg-gradient-brand bg-clip-text text-transparent">
              daily ledger
            </span>{" "}
            from one screen
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.28, ease: SMOOTH_EASE }}
            className="mx-auto mt-5 max-w-2xl font-body text-base leading-relaxed text-muted-text sm:text-lg"
          >
            Track Cash &amp; UPI collections, automate partner revenue shares,
            manage customer transactions and shop expenses — with strict
            Owner, Partner, and Worker dashboards in ByteBahi.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4, ease: SMOOTH_EASE }}
            className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Button size="lg" className="w-full sm:w-auto" asChild>
              <Link href="/register">
                <span>Register your shop</span>
                <FiArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
              asChild
            >
              <Link href="/login">
                <FiLogIn className="h-4 w-4" />
                <span>Sign in to account</span>
              </Link>
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.65, delay: 0.52, ease: SMOOTH_EASE }}
            className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-text sm:text-sm"
          >
            {[
              "Cash & UPI tracking",
              "Auto partner splits",
              "Daily IST summaries",
              "PDF & CSV exports",
            ].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <FiCheckCircle className="h-3.5 w-3.5 text-success" />
                {item}
              </span>
            ))}
          </motion.div>
        </div>

        {/* Browser Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.58, ease: SMOOTH_EASE }}
          className="mx-auto mt-12 max-w-5xl"
        >
          <div className="glass-card-prominent overflow-hidden rounded-xl border border-outline/50 shadow-2xl">
            <div className="flex items-center justify-between border-b border-outline/40 bg-surface-elevated/80 px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-danger/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-warning/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-success/80" />
              </div>
              <div className="rounded-md border border-outline/40 bg-background/60 px-3 py-1 font-mono text-[11px] text-muted-text">
                bytebahi.app/owner/dashboard
              </div>
              <span className="hidden rounded-full border border-success/30 bg-success/15 px-2 py-0.5 font-mono text-[10px] text-success sm:inline-block">
                Asia/Kolkata
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[200px_1fr]">
              <div className="hidden border-r border-outline/30 bg-background/40 p-4 lg:flex lg:flex-col lg:justify-between">
                <div className="space-y-1.5">
                  <p className="mb-3 px-2 font-title text-sm font-semibold text-on-surface">
                    <BrandName />
                  </p>
                  {[
                    { name: "Dashboard", active: true },
                    { name: "Services", active: false },
                    { name: "Entry Collection", active: false },
                    { name: "Transactions", active: false },
                    { name: "Expenses", active: false },
                    { name: "Reports", active: false },
                  ].map((nav) => (
                    <div
                      key={nav.name}
                      className={`rounded-md px-2.5 py-1.5 font-label text-xs ${nav.active
                          ? "stitch-nav-active text-on-surface"
                          : "text-muted-text"
                        }`}
                    >
                      {nav.name}
                    </div>
                  ))}
                </div>
                <div className="rounded-md border border-outline/30 bg-surface-elevated/60 p-2.5">
                  <p className="font-label text-xs font-medium text-on-surface">
                    Shop Owner
                  </p>
                  <p className="font-body text-[10px] text-muted-text">
                    Full access · IST
                  </p>
                </div>
              </div>

              <div className="space-y-4 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-headline text-lg font-semibold text-on-surface">
                      Today&apos;s Snapshot
                    </p>
                    <p className="font-body text-xs text-muted-text">
                      Sample overview — live data loads after sign in
                    </p>
                  </div>
                  <span className="rounded-md bg-gradient-primary px-3 py-1.5 font-label text-xs font-medium text-on-surface shadow-glow">
                    + New Entry
                  </span>
                </div>

                {/* Staggered KPI cards */}
                <StaggerContainer
                  delayChildren={0.1}
                  staggerChildren={0.07}
                  className="grid grid-cols-2 gap-3 sm:grid-cols-4"
                >
                  <StaggerItem className="rounded-md border border-outline/30 bg-surface-elevated/60 p-3">
                    <p className="font-body text-[11px] text-muted-text">
                      Net Revenue
                    </p>
                    <p className="mt-1 font-headline text-lg font-semibold tabular-nums text-on-surface">
                      ₹28,450
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-success">
                      +12.4%
                    </p>
                  </StaggerItem>
                  <StaggerItem className="rounded-md border border-outline/30 bg-surface-elevated/60 p-3">
                    <p className="font-body text-[11px] text-muted-text">
                      Cash Collection
                    </p>
                    <p className="mt-1 font-headline text-lg font-semibold tabular-nums text-success">
                      ₹11,200
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted-text">
                      39% share
                    </p>
                  </StaggerItem>
                  <StaggerItem className="rounded-md border border-outline/30 bg-surface-elevated/60 p-3">
                    <p className="font-body text-[11px] text-muted-text">
                      UPI Collection
                    </p>
                    <p className="mt-1 font-headline text-lg font-semibold tabular-nums text-secondary">
                      ₹17,250
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted-text">
                      61% share
                    </p>
                  </StaggerItem>
                  <StaggerItem className="rounded-md border border-outline/30 bg-surface-elevated/60 p-3">
                    <p className="font-body text-[11px] text-muted-text">
                      Expenses
                    </p>
                    <p className="mt-1 font-headline text-lg font-semibold tabular-nums text-warning">
                      ₹1,450
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted-text">
                      4 items
                    </p>
                  </StaggerItem>
                </StaggerContainer>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {/* Smooth growing bar chart */}
                  <div className="rounded-md border border-outline/30 bg-surface-elevated/50 p-4 md:col-span-2">
                    <div className="mb-3 flex items-center justify-between">
                      <p className="font-label text-xs font-medium text-on-surface">
                        Revenue Trend
                      </p>
                      <span className="font-mono text-[10px] text-muted-text">
                        Last 6 months
                      </span>
                    </div>
                    <div className="flex h-28 items-end justify-between gap-2 pt-2">
                      {BAR_DATA.map((bar, i) => (
                        <div
                          key={bar.month}
                          className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                        >
                          <motion.div
                            initial={{ scaleY: 0 }}
                            whileInView={{ scaleY: 1 }}
                            viewport={VIEWPORT_CONFIG}
                            transition={{
                              duration: 0.7,
                              delay: 0.15 + i * 0.08,
                              ease: SMOOTH_EASE,
                            }}
                            style={{ height: bar.height, transformOrigin: "bottom" }}
                            className="w-full rounded-t-sm bg-gradient-to-t from-primary-action to-secondary opacity-90 transition-opacity hover:opacity-100"
                          />
                          <span className="font-mono text-[10px] text-muted-text">
                            {bar.month}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Smooth animated split progress bars */}
                  <div className="rounded-md border border-outline/30 bg-surface-elevated/50 p-4">
                    <p className="mb-3 font-label text-xs font-medium text-on-surface">
                      Partner Split Rules
                    </p>
                    <div className="space-y-3 text-xs">
                      {[
                        {
                          label: "Shared service",
                          value: "50 / 50",
                          width: "50%",
                          textClass: "text-secondary",
                          barClass: "bg-secondary",
                        },
                        {
                          label: "Non-shared",
                          value: "100% Owner",
                          width: "100%",
                          textClass: "text-primary",
                          barClass: "bg-primary",
                        },
                        {
                          label: "Worker entry",
                          value: "100% Owner",
                          width: "100%",
                          textClass: "text-success",
                          barClass: "bg-success",
                        },
                      ].map((rule, i) => (
                        <div key={rule.label}>
                          <div className="mb-1 flex justify-between text-muted-text">
                            <span>{rule.label}</span>
                            <span className={`font-mono ${rule.textClass}`}>
                              {rule.value}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              whileInView={{ scaleX: 1 }}
                              viewport={VIEWPORT_CONFIG}
                              transition={{
                                duration: 0.75,
                                delay: 0.25 + i * 0.12,
                                ease: SMOOTH_EASE,
                              }}
                              style={{ width: rule.width, transformOrigin: "left" }}
                              className={`h-full rounded-full ${rule.barClass}`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <StaggerContainer
            delayChildren={0.05}
            staggerChildren={0.08}
            className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4"
          >
            {HERO_HIGHLIGHTS.map((stat) => (
              <StaggerItem
                key={stat.value}
                className="glass-card px-4 py-3 text-center transition-transform duration-300 hover:-translate-y-0.5"
              >
                <p className="font-headline text-lg font-bold text-on-surface sm:text-xl">
                  {stat.value}
                </p>
                <p className="mt-0.5 font-body text-xs text-muted-text">
                  {stat.label}
                </p>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </motion.div>
      </div>
    </section>
  );
}