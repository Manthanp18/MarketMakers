import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Shadcn/ui CSS variables
        background: "var(--background)",
        foreground: "var(--foreground)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",

        // Market Makers brand colors
        navy: {
          DEFAULT: "#111B2E",
          50: "#F4F5F7",
          100: "#E8EBF0",
          200: "#D1D7E1",
          300: "#A6B1C5",
          400: "#7A8BA9",
          500: "#4E648D",
          600: "#3A4D71",
          700: "#273655",
          800: "#1A2740",
          900: "#111B2E",
          950: "#0A111C",
        },
        orange: {
          DEFAULT: "#FF6B2C",
          50: "#FFF4F0",
          100: "#FFE9E0",
          200: "#FFD3C2",
          300: "#FFBD94",
          400: "#FFA766",
          500: "#FF6B2C",
          600: "#F54F0A",
          700: "#C73E08",
          800: "#993006",
          900: "#6B2204",
          950: "#3D1302",
        },
        profit: {
          DEFAULT: "#16A34A",
          light: "#22C55E",
          dark: "#15803D",
        },
        loss: {
          DEFAULT: "#DC2626",
          light: "#EF4444",
          dark: "#B91C1C",
        },
        status: {
          connected: "#16A34A",
          delayed: "#F59E0B",
          offline: "#DC2626",
          pending: "#64748B",
        },
      },
      fontFamily: {
        sans: ["Inter", "var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Space Grotesk", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        card: "12px",
      },
    },
  },
  plugins: [],
};

export default config;
