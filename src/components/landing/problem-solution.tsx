"use client";

import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";
import { PROBLEM_SOLUTION_ITEMS } from "@/data/landing-data";
import { FadeInView, StaggerContainer, StaggerItem } from "@/components/shared/motion-primitives"

export function ProblemSolutionSection() {
  return (
    <section id="why-bytebahi" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeInView className="mx-auto max-w-2xl text-center">
          <p className="font-label text-xs font-semibold uppercase tracking-widest text-secondary">
            Why this exists
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-on-background sm:text-4xl">
            Four things that quietly leak cash and time
          </h2>
          <p className="mt-3 font-body text-sm text-muted-text sm:text-base">
            Replace scattered registers and spreadsheet errors with one
            structured workflow built for multi-role shops.
          </p>
        </FadeInView>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <FadeInView x={-16} y={0} delay={0.1}>
            <div className="glass-card h-full space-y-5 border-danger/25 p-6 sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-danger/30 bg-danger/10 px-3 py-1 font-label text-xs font-medium text-danger">
                <FiAlertCircle className="h-3.5 w-3.5" />
                How it usually goes
              </div>
              <StaggerContainer
                delayChildren={0.12}
                staggerChildren={0.09}
                className="space-y-4"
              >
                {PROBLEM_SOLUTION_ITEMS.map((item) => (
                  <StaggerItem
                    key={item.problemTitle}
                    className="rounded-md border border-outline/30 bg-background/40 p-4"
                  >
                    <h3 className="font-title text-sm font-semibold text-on-surface sm:text-base">
                      {item.problemTitle}
                    </h3>
                    <p className="mt-1 font-body text-sm leading-relaxed text-muted-text">
                      {item.problemText}
                    </p>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </FadeInView>

          <FadeInView x={16} y={0} delay={0.18}>
            <div className="glass-card-prominent h-full space-y-5 border-success/30 p-6 sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1 font-label text-xs font-medium text-success">
                <FiCheckCircle className="h-3.5 w-3.5" />
                How it goes on ByteBahi
              </div>
              <StaggerContainer
                delayChildren={0.16}
                staggerChildren={0.09}
                className="space-y-4"
              >
                {PROBLEM_SOLUTION_ITEMS.map((item) => (
                  <StaggerItem
                    key={item.solutionTitle}
                    className="rounded-md border border-success/20 bg-surface-elevated/50 p-4"
                  >
                    <h3 className="font-title text-sm font-semibold text-on-surface sm:text-base">
                      {item.solutionTitle}
                    </h3>
                    <p className="mt-1 font-body text-sm leading-relaxed text-muted-text">
                      {item.solutionText}
                    </p>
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