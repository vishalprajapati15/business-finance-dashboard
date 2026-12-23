import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        background: "#090D18",
        "on-background": "#F8FAFC",
        card: "#121A2B",
        surface: "#121A2B",
        "on-surface": "#F8FAFC",
        "surface-elevated": "#1A2338",
        "on-surface-elevated": "#F8FAFC",
        "muted-text": "#94A3B8",
        outline: "#334155",
        border: "rgba(148, 163, 184, 0.14)",
        primary: {
          DEFAULT: "#6366F1",
          foreground: "#F8FAFC",
        },
        "primary-action": {
          DEFAULT: "#4F46E5",
          foreground: "#F8FAFC",
        },
        secondary: {
          DEFAULT: "#06B6D4",
          foreground: "#F8FAFC",
        },
        success: "#10B981",
        warning: "#F59E0B",
        danger: "#EF4444",
        foreground: "#F8FAFC",
        muted: {
          DEFAULT: "#1A2338",
          foreground: "#94A3B8",
        },
        accent: {
          DEFAULT: "#1A2338",
          foreground: "#F8FAFC",
        },
        destructive: {
          DEFAULT: "#EF4444",
          foreground: "#F8FAFC",
        },
        popover: {
          DEFAULT: "#121A2B",
          foreground: "#F8FAFC",
        },
        input: "rgba(148, 163, 184, 0.16)",
        ring: "#6366F1",
      },
      fontFamily: {
        sans: ["var(--font-commissioner)", "system-ui", "sans-serif"],
        body: ["var(--font-commissioner)", "system-ui", "sans-serif"],
        label: ["var(--font-commissioner)", "system-ui", "sans-serif"],
        display: ["var(--font-archivo)", "system-ui", "sans-serif"],
        headline: ["var(--font-archivo)", "system-ui", "sans-serif"],
        title: ["var(--font-archivo)", "system-ui", "sans-serif"],
        mono: ["var(--font-spline-sans-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        xl: "1.25rem",
        lg: "1rem",
        md: "0.75rem",
        sm: "0.5rem",
      },
      boxShadow: {
        glow: "0 0 24px rgba(99, 102, 241, 0.25)",
        "glow-primary": "0 8px 22px -4px rgba(79, 70, 229, 0.55)",
        card: "0 8px 30px rgba(0, 0, 0, 0.35)",
      },
      backgroundImage: {
        "gradient-primary":
          "linear-gradient(135deg, #4F46E5 0%, #5B21B6 50%, #4338CA 100%)",
        "gradient-brand":
          "linear-gradient(135deg, #6366F1 0%, #06B6D4 100%)",
      },
      transitionTimingFunction: {
        "surface-enter": "cubic-bezier(0.2, 0, 0, 1)",
        "surface-exit": "cubic-bezier(0.3, 0, 1, 1)",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
export default config;
