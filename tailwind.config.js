/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#ffffff",
        parchment: "#1f1f1f",
        card: "#1f1f1f",
        accent: "#7fb0ff",
        accentDim: "#4f7fc7",
        subtle: "#333333",
        textsubtle: "#999999",
      },
      fontFamily: {
        display: ["'IBM Plex Serif'", "serif"],
        body: ["'Inter'", "sans-serif"],
      },
    },
  },
  plugins: [],
};
