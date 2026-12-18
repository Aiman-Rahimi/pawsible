/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { display: ["var(--font-display)"], body: ["var(--font-body)"] },
      colors: { ink: "#0f3d2e", pink: "#ffc9de", butter: "#ffd84d", mist: "#f3f6f1", line: "#dfe6de", muted: "#55665d" },
    },
  },
  plugins: [],
};
