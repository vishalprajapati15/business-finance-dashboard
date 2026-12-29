"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig, motion } from "framer-motion";

export const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const VIEWPORT_CONFIG = {
    once: true,
    amount: 0.15 as const,
};

interface FadeInViewProps {
    children: ReactNode;
    className?: string;
    delay?: number;
    y?: number;
    x?: number;
    duration?: number;
}

export function FadeInView({
    children,
    className,
    delay = 0,
    y = 20,
    x = 0,
    duration = 0.65,
}: FadeInViewProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y, x }}
            whileInView={{ opacity: 1, y: 0, x: 0 }}
            viewport={VIEWPORT_CONFIG}
            transition={{ duration, delay, ease: SMOOTH_EASE }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

interface StaggerContainerProps {
    children: ReactNode;
    className?: string;
    delayChildren?: number;
    staggerChildren?: number;
}

export function StaggerContainer({
    children,
    className,
    delayChildren = 0.08,
    staggerChildren = 0.08,
}: StaggerContainerProps) {
    return (
        <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_CONFIG}
            variants={{
                hidden: {},
                visible: {
                    transition: {
                        delayChildren,
                        staggerChildren,
                    },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

interface StaggerItemProps {
    children: ReactNode;
    className?: string;
    y?: number;
    x?: number;
}

export function StaggerItem({
    children,
    className,
    y = 18,
    x = 0,
}: StaggerItemProps) {
    return (
        <motion.div
            variants={{
                hidden: { opacity: 0, y, x },
                visible: {
                    opacity: 1,
                    y: 0,
                    x: 0,
                    transition: { duration: 0.55, ease: SMOOTH_EASE },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

interface PageTransitionProps {
    children: ReactNode;
    className?: string;
}

export function PageTransition({ children, className }: PageTransitionProps) {
    const pathname = usePathname();

    return (
        <MotionConfig reducedMotion="user">
            <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: SMOOTH_EASE }}
                className={className}
            >
                {children}
            </motion.div>
        </MotionConfig>
    );
}