"use client";

import { FadeInView } from "./motion-primitives";
import type { IconType } from "react-icons";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string;
  subtitle?: string;
  icon: IconType;
  accent?: "primary" | "secondary" | "success" | "warning" | "danger";
  index?: number;
  prominent?: boolean;
}

const iconAccentMap = {
  primary: "text-primary bg-primary/15",
  secondary: "text-secondary bg-secondary/15",
  success: "text-success bg-success/15",
  warning: "text-warning bg-warning/15",
  danger: "text-danger bg-danger/15",
};

const valueAccentMap = {
  primary: "text-on-surface",
  secondary: "text-secondary",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

export function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  accent = "primary",
  index = 0,
  prominent = false,
}: StatCardProps) {
  return (
    <FadeInView className="h-full" delay={index * 0.06} y={14} duration={0.45}>
      <article
        className={cn(
          "h-full p-3.5 sm:p-5 transition-shadow duration-300 hover:shadow-glow",
          prominent ? "glass-card-prominent" : "glass-card"
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className={cn(
                "font-label text-xs font-semibold uppercase tracking-wide",
                prominent ? "text-secondary" : "text-muted-text"
              )}
            >
              {label}
            </p>
            <p
              className={cn(
                "mt-2 truncate tabular-nums",
                prominent
                  ? "font-display text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-on-surface"
                  : cn("font-headline text-lg sm:text-xl lg:text-2xl font-semibold", valueAccentMap[accent])
              )}
            >
              {value}
            </p>
            {subtitle && (
              <p className="mt-1 truncate font-body text-xs text-muted-text tabular-nums">
                {subtitle}
              </p>
            )}
          </div>
          <div
            className={cn(
              "flex shrink-0 items-center justify-center rounded-sm",
              prominent
                ? "h-9 w-9 sm:h-11 sm:w-11 bg-primary-action text-on-primary-action shadow-glow"
                : cn("h-8 w-8 sm:h-10 sm:w-10", iconAccentMap[accent])
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </article>
    </FadeInView>
  );
}