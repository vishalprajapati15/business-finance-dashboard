"use client";

import { motion } from "framer-motion";
import { ROLE_MATRIX } from "@/data/landing-data";
import { FadeInView, SMOOTH_EASE, VIEWPORT_CONFIG } from "@/components/shared/motion-primitives"

function PermissionPill({ value }: { value: "Full" | "View" | "Own" | "None" }) {
  const styles = {
    Full: "border-success/30 bg-success/15 text-success",
    Own: "border-secondary/30 bg-secondary/15 text-secondary",
    View: "border-primary/30 bg-primary/15 text-primary",
    None: "border-outline/40 bg-background/50 text-muted-text",
  };

  return (
    <span
      className={`inline-flex min-w-[54px] justify-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${styles[value]}`}
    >
      {value === "None" ? "—" : value}
    </span>
  );
}

export function RolesMatrixSection() {
  return (
    <section
      id="roles"
      className="scroll-mt-20 border-y border-outline/30 bg-surface/30 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeInView className="mx-auto max-w-2xl text-center">
          <p className="font-label text-xs font-semibold uppercase tracking-widest text-primary">
            Role-based access control
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-on-background sm:text-4xl">
            Give every person exactly the access they need
          </h2>
          <p className="mt-3 font-body text-sm text-muted-text sm:text-base">
            Enforced at proxy middleware, server layouts, and every API route —
            scoped strictly to your shop and role.
          </p>
        </FadeInView>

        <FadeInView delay={0.12} className="glass-card mx-auto mt-10 max-w-4xl overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="border-b border-outline/40 bg-surface-elevated/70">
                  <th className="px-5 py-3.5 font-label text-xs font-semibold uppercase tracking-wider text-muted-text">
                    Module
                  </th>
                  <th className="px-4 py-3.5 text-center font-label text-xs font-semibold uppercase tracking-wider text-on-surface">
                    Owner
                  </th>
                  <th className="px-4 py-3.5 text-center font-label text-xs font-semibold uppercase tracking-wider text-on-surface">
                    Partner
                  </th>
                  <th className="px-4 py-3.5 text-center font-label text-xs font-semibold uppercase tracking-wider text-on-surface">
                    Worker
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline/30">
                {ROLE_MATRIX.map((row, index) => (
                  <motion.tr
                    key={row.module}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={VIEWPORT_CONFIG}
                    transition={{
                      duration: 0.45,
                      delay: 0.08 + index * 0.045,
                      ease: SMOOTH_EASE,
                    }}
                    className="transition-colors hover:bg-surface-elevated/40"
                  >
                    <td className="px-5 py-3 font-body text-sm text-on-surface">
                      {row.module}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <PermissionPill value={row.owner} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <PermissionPill value={row.partner} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <PermissionPill value={row.worker} />
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </FadeInView>
      </div>
    </section>
  );
}