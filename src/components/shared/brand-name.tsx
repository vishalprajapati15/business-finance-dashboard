"use client";

import Image from "next/image";
import { MotionConfig, motion, useReducedMotion } from "framer-motion";
import { SMOOTH_EASE } from "./motion-primitives";
import { cn } from "@/lib/utils";

const BRAND_SHIMMER_GRADIENT =
    "linear-gradient(100deg, #4576E8 0%, #38BDF8 26%, #7DD3FC 44%, #F8FAFC 50%, #7DD3FC 56%, #38BDF8 74%, #4576E8 100%)";

const LEDGER_LINE_GRADIENT =
    "linear-gradient(90deg, rgba(69, 118, 232, 0.35) 0%, #4576E8 40%, #38BDF8 75%, rgba(56, 189, 248, 0.25) 100%)";

export type BrandNameSize = "inherit" | "sm" | "md" | "lg" | "xl";

const SIZE_CLASSES: Record<BrandNameSize, string> = {
    inherit: "",
    sm: "text-base sm:text-lg",
    md: "text-xl sm:text-2xl md:text-3xl",
    lg: "text-2xl sm:text-3xl md:text-4xl lg:text-5xl",
    xl: "text-3xl sm:text-4xl md:text-5xl lg:text-6xl",
};

const UNDERLINE_CONFIG: Record<
    BrandNameSize,
    { wrapperPad: string; lineHeight: string; topOffset: string }
> = {
    inherit: { wrapperPad: "pb-1.5", lineHeight: "h-[1.5px]", topOffset: "bottom-[4px]" },
    sm: { wrapperPad: "pb-1.5", lineHeight: "h-[1.5px]", topOffset: "bottom-[4px]" },
    md: { wrapperPad: "pb-2", lineHeight: "h-[2px]", topOffset: "bottom-[5px]" },
    lg: { wrapperPad: "pb-2.5", lineHeight: "h-[2px]", topOffset: "bottom-[6px]" },
    xl: { wrapperPad: "pb-3", lineHeight: "h-[2.5px]", topOffset: "bottom-[7px]" },
};

export type BrandLogoSize = "xs" | "sm" | "md" | "lg" | "xl";

const LOGO_SIZE_CONFIG: Record<
    BrandLogoSize,
    { box: string; ringInset: string; radius: string; px: number }
> = {
    xs: { box: "h-7 w-7", ringInset: "-inset-1", radius: "rounded-md", px: 28 },
    sm: { box: "h-8 w-8", ringInset: "-inset-1", radius: "rounded-lg", px: 32 },
    md: { box: "h-9 w-9", ringInset: "-inset-1.5", radius: "rounded-lg", px: 36 },
    lg: { box: "h-12 w-12 sm:h-14 sm:w-14", ringInset: "-inset-2", radius: "rounded-xl", px: 56 },
    xl: { box: "h-16 w-16 sm:h-20 sm:w-20", ringInset: "-inset-2", radius: "rounded-xl", px: 80 },
};

export interface BrandLogoProps {
    size?: BrandLogoSize;
    showRing?: boolean;
    priority?: boolean;
    className?: string;
}

export function BrandLogo({
    size = "md",
    showRing = true,
    priority = true,
    className,
}: BrandLogoProps) {
    const reduceMotion = useReducedMotion();
    const cfg = LOGO_SIZE_CONFIG[size];

    return (
        <MotionConfig reducedMotion="user">
            <div className={cn("relative shrink-0", className)}>
                {showRing && (
                    <motion.span
                        aria-hidden="true"
                        className={cn(
                            "pointer-events-none absolute rounded-2xl border border-secondary/35",
                            cfg.ringInset
                        )}
                        animate={
                            reduceMotion
                                ? undefined
                                : { rotate: 360, opacity: [0.35, 0.85, 0.35] }
                        }
                        transition={{
                            rotate: { duration: 7, ease: "linear", repeat: Infinity },
                            opacity: { duration: 2.4, ease: "easeInOut", repeat: Infinity },
                        }}
                    />
                )}
                <motion.div
                    className={cn(
                        "relative overflow-hidden border border-primary/50 bg-surface shadow-glow",
                        cfg.box,
                        cfg.radius
                    )}
                    animate={
                        reduceMotion
                            ? undefined
                            : size === "xs" || size === "sm" || size === "md"
                                ? { scale: [1, 1.07, 1], opacity: [0.88, 1, 0.88] }
                                : { scale: [1, 1.06, 1], y: [0, -4, 0] }
                    }
                    transition={
                        size === "xs" || size === "sm" || size === "md"
                            ? { duration: 1.8, ease: "easeInOut", repeat: Infinity }
                            : { duration: 2.4, ease: SMOOTH_EASE, repeat: Infinity }
                    }
                >
                    <Image
                        src="/logo_full.png"
                        alt="ByteBahi logo"
                        width={cfg.px}
                        height={cfg.px}
                        priority={priority}
                        className="h-full w-full scale-125 object-cover"
                    />
                </motion.div>
            </div>
        </MotionConfig>
    );
}

export interface BrandNameProps {
    className?: string;
    size?: BrandNameSize;
    loopLines?: boolean;
    showLines?: boolean;
    duration?: number;
}

export function BrandName({
    className,
    size = "inherit",
    loopLines = true,
    showLines = true,
    duration = 3.2,
}: BrandNameProps) {
    const reduceMotion = useReducedMotion();
    const lineStyle = UNDERLINE_CONFIG[size];

    const ledgerLines = [
        { position: `inset-x-0 ${lineStyle.topOffset}`, delay: 0 },
        { position: "left-0 right-[8%] bottom-0", delay: 0.2 },
    ];

    return (
        <MotionConfig reducedMotion="user">
            <span
                className={cn(
                    "relative inline-block whitespace-nowrap font-display font-bold tracking-tight select-none",
                    SIZE_CLASSES[size],
                    showLines && lineStyle.wrapperPad,
                    className
                )}
            >
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-3/5 -translate-y-1/2 rounded-full bg-primary/20 blur-md"
                />

                <motion.span
                    className="inline-block bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(56,189,248,0.28)]"
                    style={{
                        backgroundImage: BRAND_SHIMMER_GRADIENT,
                        backgroundSize: "240% 100%",
                    }}
                    animate={
                        reduceMotion
                            ? { backgroundPosition: "50% 0%" }
                            : { backgroundPosition: ["240% 0%", "0% 0%"] }
                    }
                    transition={
                        reduceMotion
                            ? { duration: 0 }
                            : { duration, ease: "linear", repeat: Infinity }
                    }
                >
                    ByteBahi
                </motion.span>

                {showLines &&
                    ledgerLines.map(({ position, delay }, idx) => (
                        <motion.span
                            key={position}
                            aria-hidden="true"
                            className={cn(
                                "absolute origin-left rounded-full",
                                lineStyle.lineHeight,
                                position
                            )}
                            style={{ backgroundImage: LEDGER_LINE_GRADIENT }}
                            initial={
                                reduceMotion
                                    ? { scaleX: 1, opacity: 1 }
                                    : { scaleX: 0, opacity: 0.3 }
                            }
                            animate={
                                reduceMotion
                                    ? { scaleX: 1, opacity: 0.9 }
                                    : loopLines
                                        ? {
                                            scaleX: [0, 1, 1, 0],
                                            opacity: [0.35, 1, 0.95, 0.2],
                                        }
                                        : { scaleX: 1, opacity: 1 }
                            }
                            transition={
                                reduceMotion
                                    ? { duration: 0 }
                                    : loopLines
                                        ? {
                                            duration: 2.8,
                                            delay: delay + idx * 0.08,
                                            ease: SMOOTH_EASE,
                                            repeat: Infinity,
                                            repeatDelay: 0.25,
                                        }
                                        : {
                                            duration: 0.8,
                                            delay: 0.2 + idx * 0.16,
                                            ease: SMOOTH_EASE,
                                        }
                            }
                        />
                    ))}
            </span>
        </MotionConfig>
    );
}

export type BrandLoaderVariant = "fullscreen" | "section" | "inline";

export interface BrandLoaderProps {
    variant?: BrandLoaderVariant;
    message?: string;
    subtitle?: string;
    size?: BrandNameSize;
    showLogo?: boolean;
    className?: string;
}

const DEFAULT_LOADER_SIZES: Record<BrandLoaderVariant, BrandNameSize> = {
    fullscreen: "xl",
    section: "lg",
    inline: "sm",
};

export function BrandLoader({
    variant = "section",
    message = "Fetching your ledger data",
    subtitle,
    size,
    showLogo = true,
    className,
}: BrandLoaderProps) {
    const reduceMotion = useReducedMotion();
    const resolvedSize = size ?? DEFAULT_LOADER_SIZES[variant];

    const isFullscreen = variant === "fullscreen";
    const isInline = variant === "inline";

    if (isInline) {
        return (
            <MotionConfig reducedMotion="user">
                <div
                    role="status"
                    aria-live="polite"
                    className={cn(
                        "inline-flex items-center gap-3 rounded-lg border border-outline/40 bg-surface/80 px-4 py-2.5 backdrop-blur-xl",
                        className
                    )}
                >
                    {showLogo && <BrandLogo size="xs" showRing={false} />}
                    <div className="flex flex-col leading-none">
                        <BrandName size={resolvedSize} loopLines duration={2.6} />
                        {message && (
                            <span className="mt-1 font-body text-[11px] text-muted-text">
                                {message}
                            </span>
                        )}
                    </div>
                </div>
            </MotionConfig>
        );
    }

    return (
        <MotionConfig reducedMotion="user">
            <div
                role="status"
                aria-live="polite"
                className={cn(
                    "relative flex w-full flex-col items-center justify-center overflow-hidden text-center",
                    isFullscreen
                        ? "fixed inset-0 z-50 min-h-screen bg-background/95 px-6 backdrop-blur-md"
                        : "glass-card min-h-[260px] px-6 py-12 sm:min-h-[320px] sm:py-16",
                    className
                )}
            >
                <motion.div
                    aria-hidden="true"
                    className={cn(
                        "pointer-events-none absolute rounded-full blur-3xl",
                        isFullscreen
                            ? "h-80 w-80 sm:h-[420px] sm:w-[420px]"
                            : "h-56 w-56 sm:h-72 sm:w-72"
                    )}
                    style={{
                        background:
                            "radial-gradient(circle, rgba(69,118,232,0.28) 0%, rgba(56,189,248,0.12) 45%, transparent 72%)",
                    }}
                    animate={
                        reduceMotion
                            ? { scale: 1, opacity: 0.7 }
                            : { scale: [0.92, 1.12, 0.92], opacity: [0.55, 0.95, 0.55] }
                    }
                    transition={{ duration: 3.4, ease: "easeInOut", repeat: Infinity }}
                />

                {showLogo && (
                    <BrandLogo
                        size={isFullscreen ? "xl" : "lg"}
                        className="mb-5 sm:mb-6"
                    />
                )}

                <BrandName size={resolvedSize} loopLines duration={2.8} />

                {(subtitle ?? (isFullscreen ? "Smart Business Ledger" : undefined)) && (
                    <p className="mt-2 font-body text-[11px] uppercase tracking-[0.22em] text-muted-text sm:text-xs">
                        {subtitle ?? "Smart Business Ledger"}
                    </p>
                )}

                <div
                    aria-hidden="true"
                    className={cn(
                        "relative mt-6 h-[3px] overflow-hidden rounded-full bg-surface-elevated ring-1 ring-outline/40",
                        isFullscreen ? "w-52 sm:w-64 md:w-72" : "w-44 sm:w-56"
                    )}
                >
                    <motion.div
                        className="h-full w-2/5 rounded-full"
                        style={{
                            background:
                                "linear-gradient(90deg, transparent 0%, #1E40AF 15%, #4576E8 50%, #38BDF8 85%, transparent 100%)",
                        }}
                        animate={
                            reduceMotion ? { x: "75%" } : { x: ["-100%", "260%"] }
                        }
                        transition={
                            reduceMotion
                                ? { duration: 0 }
                                : { duration: 1.5, ease: "easeInOut", repeat: Infinity }
                        }
                    />
                </div>

                {message && (
                    <div className="mt-4 flex items-center gap-1.5 font-body text-xs text-muted-text sm:text-sm">
                        <span>{message}</span>
                        {!reduceMotion && (
                            <span
                                className="inline-flex items-center gap-0.5"
                                aria-hidden="true"
                            >
                                {[0, 1, 2].map((dot) => (
                                    <motion.span
                                        key={dot}
                                        className="h-1 w-1 rounded-full bg-secondary"
                                        animate={{ opacity: [0.25, 1, 0.25], y: [0, -2, 0] }}
                                        transition={{
                                            duration: 1.1,
                                            delay: dot * 0.18,
                                            repeat: Infinity,
                                            ease: "easeInOut",
                                        }}
                                    />
                                ))}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </MotionConfig>
    );
}