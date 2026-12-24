import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

/** Lets opacity modifiers (bg-primary/10) work with CSS-variable colours. */
const v = (name: string) => `color-mix(in srgb, var(${name}) calc(<alpha-value> * 100%), transparent)`;

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: v("--background"),
        foreground: v("--foreground"),
        card: {
          DEFAULT: v("--card"),
          foreground: v("--card-foreground"),
        },
        popover: {
          DEFAULT: v("--popover"),
          foreground: v("--popover-foreground"),
        },
        primary: {
          DEFAULT: v("--primary"),
          foreground: v("--primary-foreground"),
          hover: v("--primary-hover"),
        },
        secondary: {
          DEFAULT: v("--secondary"),
          foreground: v("--secondary-foreground"),
        },
        muted: {
          DEFAULT: v("--muted"),
          foreground: v("--muted-foreground"),
        },
        accent: {
          DEFAULT: v("--accent"),
          foreground: v("--accent-foreground"),
        },
        destructive: {
          DEFAULT: v("--destructive"),
          foreground: v("--destructive-foreground"),
        },
        border: v("--border"),
        input: v("--input"),
        ring: v("--ring"),
        success: { DEFAULT: v("--success"), soft: v("--success-soft") },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "2xl": "1rem",
        "3xl": "1.25rem",
      },
      boxShadow: {
        xs: "0 1px 2px 0 rgb(31 20 24 / 0.05)",
        page: "0 0 0 1px rgb(31 20 24 / 0.08), 0 2px 6px -1px rgb(31 20 24 / 0.10)",
        pop: "var(--shadow-pop)",
      },
      spacing: {
        "18": "4.5rem",
        "22": "5.5rem",
      },
    },
  },
  plugins: [animate],
};

export default config;
