/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "var(--cream)",
        butter: "var(--butter)",
        sky: "var(--sky)",
        royal: "var(--royal)",
        oxblood: "var(--oxblood)",
      },
      fontFamily: {
        yuji: ["'Yuji Mai'", "serif"],
        lilex: ["'Lilex'", "monospace", "ui-monospace"],
      },
      boxShadow: {
        stamp: "6px 6px 0px #5E0A0A",
        "stamp-sm": "3px 3px 0px #5E0A0A",
        "stamp-lg": "8px 8px 0px #5E0A0A",
        "stamp-sky": "6px 6px 0px #C0E6FF",
        "stamp-butter": "6px 6px 0px #FFF9C7",
      },
      borderRadius: {
        wobbly: "24px",
      }
    },
  },
  plugins: [],
}
