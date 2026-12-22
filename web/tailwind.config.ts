import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { sari: "#ffc02e", murekkep: "#14213a", gri: "#4a5872", sis: "#eef2f7", cizgi: "#d5dce6", mavi: "#1550c0" },
      fontFamily: { sans: ["var(--font-schibsted)", "system-ui", "sans-serif"] },
      maxWidth: { sayfa: "72rem", metin: "42rem" },
    },
  },
  plugins: [],
};

export default config;
