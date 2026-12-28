"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiChevronDown } from "react-icons/fi";
import { FAQ_ITEMS } from "@/data/landing-data";
import {
  FadeInView,
  SMOOTH_EASE,
  StaggerContainer,
  StaggerItem,
} from "@/components/shared/motion-primitives";

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <FadeInView className="text-center">
          <p className="font-label text-xs font-semibold uppercase tracking-widest text-secondary">
            Questions
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-on-background sm:text-4xl">
            Frequently asked questions
          </h2>
        </FadeInView>

        <StaggerContainer
          delayChildren={0.08}
          staggerChildren={0.07}
          className="mt-10 space-y-3"
        >
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <StaggerItem
                key={item.question}
                className="glass-card overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-elevated/30"
                >
                  <span className="font-title text-sm font-semibold text-on-surface sm:text-base">
                    {item.question}
                  </span>
                  <FiChevronDown
                    className={`h-4 w-4 shrink-0 text-muted-text transition-transform duration-300 ${
                      isOpen ? "rotate-180 text-secondary" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.32, ease: SMOOTH_EASE }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-outline/30 px-5 py-4 font-body text-sm leading-relaxed text-muted-text">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}