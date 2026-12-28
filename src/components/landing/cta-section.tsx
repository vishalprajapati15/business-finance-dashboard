"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { FiArrowRight, FiLogIn } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { SMOOTH_EASE, VIEWPORT_CONFIG } from "@/components/shared/motion-primitives"

export function CtaSection() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 22, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={VIEWPORT_CONFIG}
          transition={{ duration: 0.7, ease: SMOOTH_EASE }}
          className="glass-card-prominent relative overflow-hidden rounded-xl p-8 text-center sm:p-12"
        >
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-primary/20 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full bg-secondary/20 blur-[90px]" />

          <div className="relative z-10 mx-auto max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-on-background sm:text-4xl">
              Ready to bring order to every rupee?
            </h2>
            <p className="mt-3 font-body text-sm text-muted-text sm:text-base">
              Register your shop owner account to configure services and add
              partners or workers, or sign in to continue to your dashboard.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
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
                  <span>Login</span>
                </Link>
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}