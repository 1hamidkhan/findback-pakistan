/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#eef4fb", 100: "#d9e6f5", 200: "#b6cfe9", 300: "#86add6",
          400: "#5286bd", 500: "#2f67a1", 600: "#1f4f80", 700: "#173d64",
          800: "#12324f", 900: "#102A43", 950: "#0a1e30",
        },
        brand: {
          50: "#e8f7f4", 100: "#cfeee8", 200: "#a0e0d3", 300: "#6acbb8",
          400: "#38b09a", 500: "#1a9a83", 600: "#0F9D8A", 700: "#0c7f70",
          800: "#0a665b", 900: "#085248", 950: "#04332e",
        },
        royal: {
          50: "#eff5ff", 100: "#dbeafe", 200: "#bfdbfe", 300: "#93c5fd",
          400: "#60a5fa", 500: "#3b82f6", 600: "#2563EB", 700: "#1d4ed8",
          800: "#1e40af", 900: "#1e3a8a", 950: "#172554",
        },
        ink: "#1F2937",
        muted: "#64748B",
        surface: "#FFFFFF",
        page: "#F7F9FC",
        line: "#E5EAF1",
        success: "#16A34A",
        warning: "#D97706",
        error: "#DC2626",
      },
      fontFamily: {
        sans: [
          "Inter", "system-ui", "-apple-system", "\"Segoe UI\"", "Roboto",
          "\"Noto Sans\"", "Arial", "sans-serif",
        ],
        urdu: ["\"Noto Nastaliq Urdu\"", "\"Noto Naskh Arabic\"", "serif"],
        naskh: ["\"Noto Naskh Arabic\"", "\"Segoe UI\"", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,42,67,.05), 0 4px 16px rgba(16,42,67,.06)",
        lift: "0 2px 4px rgba(16,42,67,.07), 0 12px 28px rgba(16,42,67,.12)",
      },
      borderRadius: { xl: "0.75rem", "2xl": "1rem" },
      keyframes: {
        fadeUp: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        slideIn: { from: { opacity: "0", transform: "translateX(-12px)" }, to: { opacity: "1", transform: "translateX(0)" } },
        scaleIn: { from: { opacity: "0", transform: "scale(.97)" }, to: { opacity: "1", transform: "scale(1)" } },
      },
      animation: {
        fadeUp: "fadeUp .35s ease both",
        slideIn: "slideIn .3s ease both",
        scaleIn: "scaleIn .22s ease both",
      },
    },
  },
  plugins: [],
};
