import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        background: "#060B19",
        "on-background": "#F8FAFC",
        card: "#0C1530",
        surface: "#0C1530",
        "on-surface": "#F8FAFC",
        "surface-elevated": "#132044",
        "on-surface-elevated": "#F8FAFC",
        "muted-text": "#96A6C8",
        outline: "#27396B",
        border: "rgba(122, 152, 224, 0.16)",
        primary: {
          DEFAULT: "#4576E8",
          foreground: "#F8FAFC",
        },
        "primary-action": {
          DEFAULT: "#1E40AF",
          foreground: "#F8FAFC",
        },
        "on-primary-action": "#F8FAFC",
        secondary: {
          DEFAULT: "#38BDF8",
          foreground: "#04122B",
        },
        success: "#10B981",
        warning: "#F59E0B",
        danger: "#EF4444",
        foreground: "#F8FAFC",
        muted: {
          DEFAULT: "#132044",
          foreground: "#96A6C8",
        },
        accent: {
          DEFAULT: "#132044",
          foreground: "#F8FAFC",
        },
        destructive: {
          DEFAULT: "#EF4444",
          foreground: "#F8FAFC",
        },
        popover: {
          DEFAULT: "#0C1530",
          foreground: "#F8FAFC",
        },
        input: "rgba(122, 152, 224, 0.22)",
        ring: "#4576E8",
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
        glow: "0 0 24px rgba(69, 118, 232, 0.25)",
        "glow-primary": "0 8px 22px -4px rgba(30, 64, 175, 0.65)",
        card: "0 8px 30px rgba(1, 5, 18, 0.5)",
      },
      backgroundImage: {
        "gradient-primary":
          "linear-gradient(135deg, #1D4ED8 0%, #1E40AF 50%, #1E3A8A 100%)",
        "gradient-brand":
          "linear-gradient(135deg, #4576E8 0%, #38BDF8 100%)",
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