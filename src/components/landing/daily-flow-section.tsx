"use client";

import { FiCheckCircle } from "react-icons/fi";
import { DAILY_FLOW_STEPS } from "@/data/landing-data";
import { FadeInView, StaggerContainer, StaggerItem } from "@/components/shared/motion-primitives"

const TONE_BADGE = {
  primary: "border-primary/30 bg-primary/10 text-primary",
  secondary: "border-secondary/30 bg-secondary/10 text-secondary",
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
};

export function DailyFlowSection() {
  return (
    <section id="daily-flow" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <FadeInView x={-16} y={0} className="space-y-5">
            <p className="font-label text-xs font-semibold uppercase tracking-widest text-secondary">
              Daily reconciliation
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-on-background sm:text-4xl">
              From opening entry to IST day-end close
            </h2>
            <p className="font-body text-sm leading-relaxed text-muted-text sm:text-base">
              ByteBahi tracks every rupee entering and leaving your shop across
              Cash and UPI so closing at night takes minutes — and every summary
              ties straight back to the individual entry.
            </p>
            <StaggerContainer
              delayChildren={0.1}
              staggerChildren={0.07}
              className="space-y-2.5 text-sm text-muted-text"
            >
              {[
                "UTC storage with exact Asia/Kolkata daily boundaries",
                "Separate Cash vs UPI totals after expenses",
                "Automated daily summary emails for Owner and Partners",
                "One-click Daily History archive for past business days",
              ].map((line) => (
                <StaggerItem
                  key={line}
                  y={8}
                  className="flex items-start gap-2.5"
                >
                  <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>{line}</span>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </FadeInView>

          <FadeInView x={16} y={0} delay={0.12}>
            <div className="glass-card p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-outline/30 pb-3">
                <div>
                  <p className="font-title text-sm font-semibold text-on-surface">
                    Sample Trading Day Timeline
                  </p>
                  <p className="font-body text-xs text-muted-text">
                    Closed &amp; reconciled automatically
                  </p>
                </div>
                <span className="rounded-full border border-success/30 bg-success/15 px-2.5 py-0.5 font-mono text-[11px] text-success">
                  Matched
                </span>
              </div>

              <StaggerContainer
                delayChildren={0.14}
                staggerChildren={0.1}
                className="space-y-3"
              >
                {DAILY_FLOW_STEPS.map((step) => (
                  <StaggerItem
                    key={step.time}
                    x={12}
                    y={0}
                    className="flex items-start justify-between gap-4 rounded-md border border-outline/30 bg-surface-elevated/50 p-3.5 transition-colors hover:border-primary/30"
                  >
                    <div>
                      <p className="font-mono text-[11px] text-muted-text">
                        {step.time}
                      </p>
                      <p className="mt-0.5 font-title text-sm font-semibold text-on-surface">
                        {step.title}
                      </p>
                      <p className="mt-1 font-body text-xs leading-relaxed text-muted-text">
                        {step.meta}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 font-label text-[10px] font-medium ${TONE_BADGE[step.tone]}`}
                    >
                      {step.tag}
                    </span>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </FadeInView>
        </div>
      </div>
    </section>
  );
}