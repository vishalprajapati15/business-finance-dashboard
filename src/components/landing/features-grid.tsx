"use client";

import { FiCheck } from "react-icons/fi";
import { FEATURES } from "@/data/landing-data";
import { FadeInView, StaggerContainer, StaggerItem } from "@/components/shared/motion-primitives"
const ACCENT_STYLES = {
  primary: "border-primary/30 bg-primary/10 text-primary",
  secondary: "border-secondary/30 bg-secondary/10 text-secondary",
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
};

export function FeaturesGrid() {
  return (
    <section
      id="features"
      className="scroll-mt-20 border-y border-outline/30 bg-surface/30 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeInView className="mx-auto max-w-2xl text-center">
          <p className="font-label text-xs font-semibold uppercase tracking-widest text-primary">
            Everything included
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-on-background sm:text-4xl">
            Eight core modules. One clean workspace.
          </h2>
          <p className="mt-3 font-body text-sm text-muted-text sm:text-base">
            Every feature below powers your ByteBahi dashboard out of the box
            with real MongoDB persistence and server-side validation.
          </p>
        </FadeInView>

        <StaggerContainer
          delayChildren={0.08}
          staggerChildren={0.07}
          className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <StaggerItem key={feature.title} className="h-full">
                <article className="glass-card flex h-full flex-col p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-glow">
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-md border ${ACCENT_STYLES[feature.accent]}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-title text-base font-semibold text-on-surface">
                    {feature.title}
                  </h3>
                  <p className="mt-2 font-body text-sm leading-relaxed text-muted-text">
                    {feature.description}
                  </p>
                  <ul className="mt-4 space-y-1.5 border-t border-outline/30 pt-3 text-xs text-muted-text">
                    {feature.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <FiCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}