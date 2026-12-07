/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', "system-ui", "sans-serif"],
        display: ['"Space Grotesk"', '"Inter"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      colors: {
        void: "#040714",
        navy: "#0a0f24",
        surface: "#0f172a",
        electric: {
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
        },
        cyber: {
          400: "#22d3ee",
          500: "#06b6d4",
        },
        aurora: {
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#7c3aed",
        },
      },
      boxShadow: {
        glow: "0 0 35px -10px rgba(59, 130, 246, 0.45)",
        "glow-purple": "0 0 35px -10px rgba(139, 92, 246, 0.45)",
      },
    },
  },
  plugins: [],
};
