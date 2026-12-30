import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { ink: "#172033", muted: "#697386", line: "#e6e9ef", accent: "#6658e8" }, boxShadow: { soft: "0 12px 40px rgba(25,35,60,.08)" } } },
  plugins: []
};
export default config;
