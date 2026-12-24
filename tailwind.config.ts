/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}", "./lib/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: { ink: "#000000", deep: "#02040a" },
      fontFamily: { display: ["'Cormorant Garamond'", "Georgia", "serif"], body: ["'Avenir Next'", "'Segoe UI'", "sans-serif"] },
      boxShadow: { glow: "0 0 40px rgba(77, 234, 255, 0.35)" },
    },
  },
  plugins: [],
};
