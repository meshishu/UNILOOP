import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#12172B",
        navy: {
          DEFAULT: "#1F2A56",
          light: "#324277",
          dark: "#141B3C",
        },
        gold: {
          DEFAULT: "#E4A82C",
          light: "#F4C862",
          dark: "#B8850E",
        },
        paper: "#F5F6F8",
        verified: "#2F8F6E",
        danger: "#C4453D",
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "serif"],
        sans: ["var(--font-inter)", "sans-serif"],
      },
      borderRadius: {
        card: "14px",
      },
    },
  },
  plugins: [],
};
export default config;
