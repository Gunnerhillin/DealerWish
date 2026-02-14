import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/pages/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0f172a",
        card: "#1e293b",
        primary: "#3b82f6",
        success: "#22c55e",
        warning: "#f59e0b",
      },
    },
  },
  plugins: [],
};

export default config;
