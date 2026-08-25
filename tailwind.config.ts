import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "#080C14",
        surface: "#0E1424",
        card: "#121A2D",
        "card-hover": "#17213A",
        border: "#1E2A44",
        "border-light": "#2A3A5E",
        primary: {
          DEFAULT: "#6366F1",
          hover: "#4F46E5",
          light: "#818CF8",
          glow: "rgba(99, 102, 241, 0.25)",
        },
        cyan: {
          DEFAULT: "#06B6D4",
          glow: "rgba(6, 182, 212, 0.25)",
        },
        emerald: {
          DEFAULT: "#10B981",
          glow: "rgba(16, 185, 129, 0.25)",
        },
        amber: {
          DEFAULT: "#F59E0B",
          glow: "rgba(245, 158, 11, 0.25)",
        },
        violet: {
          DEFAULT: "#8B5CF6",
          glow: "rgba(139, 92, 246, 0.25)",
        },
        rose: {
          DEFAULT: "#F43F5E",
          glow: "rgba(244, 63, 94, 0.25)",
        },
        foreground: "#F8FAFC",
        muted: "#94A3B8",
        "muted-dark": "#64748B",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "18px",
        bento: "22px",
      },
      boxShadow: {
        bento: "0 4px 20px -2px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.05)",
        bentoHover: "0 10px 30px -4px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(99, 102, 241, 0.3)",
        glowCyan: "0 0 25px -4px rgba(6, 182, 212, 0.3)",
        glowEmerald: "0 0 25px -4px rgba(16, 185, 129, 0.3)",
        glowViolet: "0 0 25px -4px rgba(139, 92, 246, 0.3)",
        glowAmber: "0 0 25px -4px rgba(245, 158, 11, 0.3)",
        glowIndigo: "0 0 25px -4px rgba(99, 102, 241, 0.3)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.4", transform: "scale(1)" },
          "50%": { opacity: "0.8", transform: "scale(1.05)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) both",
        "fade-in": "fade-in 0.3s ease both",
        "pulse-slow": "pulseGlow 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
