"use client";

import { MotionConfig, motion } from "framer-motion";
import { SMOOTH_EASE } from "./motion-primitives";
import { cn } from "@/lib/utils";

export function BrandName({ className }: { className?: string }) {
    return (
        <MotionConfig reducedMotion="user">
            <motion.span
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className={cn("relative inline-block whitespace-nowrap pb-1.5 text-on-surface", className)}
            >
                Byte<span className="text-secondary">Bahi</span>
                {["bottom-[3px]", "bottom-0"].map((position, i) => (
                    <motion.span
                        key={position}
                        aria-hidden="true"
                        className={cn("absolute inset-x-0 h-px origin-left bg-primary", position)}
                        variants={{ hidden: { scaleX: 0 }, visible: { scaleX: 1 } }}
                        transition={{ duration: 0.8, delay: 0.25 + i * 0.18, ease: SMOOTH_EASE }}
                    />
                ))}
            </motion.span>
        </MotionConfig>
    );
}