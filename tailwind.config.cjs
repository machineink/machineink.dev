const colors = require("tailwindcss/colors");

// Brand colours come straight from the game's intro (vox-client intro::colours).
const vermilion = {
  50: "#fdf1ee", 100: "#fbdcd5", 200: "#f6b6a8", 300: "#ef8b75", 400: "#e8654b",
  500: "#e0442c", 600: "#c33520", 700: "#9e2a1a", 800: "#7d2317", 900: "#5e1c13", 950: "#330d08", DEFAULT: "#e0442c",
};

const tremorColors = "slate|gray|zinc|neutral|stone|red|orange|amber|emerald|sky|vermilion";

// MI_SITE=1 (build-site.tsx): only the live page's classes, no Tremor.
const site = !!process.env.MI_SITE;

module.exports = {
  darkMode: "class",
  content: site
    ? ["./src/designs/01-paper.tsx", "./src/brand.tsx", "./src/client/**/*.ts", "./build-site.tsx"]
    : ["./src/**/*.{ts,tsx}", "./node_modules/@tremor/**/*.{js,ts,jsx,tsx}"],
  theme: {
    transparent: "transparent",
    current: "currentColor",
    extend: {
      colors: {
        ink: { DEFAULT: "#0e1116", soft: "#1a1f27", deep: "#050608" },
        paper: { DEFAULT: "#f2efe6", warm: "#e9e4d6", shade: "#d9d3c2" },
        steel: { DEFAULT: "#757d87", light: "#a3aab2", dark: "#4a5059" },
        vermilion,
        tremor: {
          brand: { faint: vermilion[50], muted: vermilion[200], subtle: vermilion[400], DEFAULT: vermilion[500], emphasis: vermilion[700], inverted: colors.white },
          background: { muted: "#ebe7dc", subtle: "#e4dfd2", DEFAULT: "#f7f5ef", emphasis: "#4a5059" },
          border: { DEFAULT: "#d9d3c2" },
          ring: { DEFAULT: "#d9d3c2" },
          content: { subtle: "#a3aab2", DEFAULT: "#757d87", emphasis: "#3a3f47", strong: "#0e1116", inverted: colors.white },
        },
        "dark-tremor": {
          brand: { faint: "#1a0a07", muted: vermilion[950], subtle: vermilion[800], DEFAULT: vermilion[500], emphasis: vermilion[400], inverted: vermilion[950] },
          background: { muted: "#0a0c10", subtle: "#1a1f27", DEFAULT: "#0e1116", emphasis: "#d1d5db" },
          border: { DEFAULT: "#262c35" },
          ring: { DEFAULT: "#262c35" },
          content: { subtle: "#4a5059", DEFAULT: "#757d87", emphasis: "#c9ced4", strong: "#f2efe6", inverted: "#0e1116" },
        },
      },
      boxShadow: {
        "tremor-input": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        "tremor-card": "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
        "tremor-dropdown": "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
        "dark-tremor-input": "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        "dark-tremor-card": "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
        "dark-tremor-dropdown": "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
      },
      borderRadius: { "tremor-small": "0.375rem", "tremor-default": "0.5rem", "tremor-full": "9999px" },
      fontSize: {
        "tremor-label": ["0.75rem", { lineHeight: "1rem" }],
        "tremor-default": ["0.875rem", { lineHeight: "1.25rem" }],
        "tremor-title": ["1.125rem", { lineHeight: "1.75rem" }],
        "tremor-metric": ["1.875rem", { lineHeight: "2.25rem" }],
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', "monospace"],
      },
    },
  },
  safelist: site ? [] : [
    // Tremor writes a custom colour's bare name (bg-vermilion), with bg-opacity for tints.
    { pattern: /^(bg|text|border|ring|stroke|fill)-vermilion$/, variants: ["dark", "hover"] },
    { pattern: new RegExp(`^(bg|text|border|ring|stroke|fill)-(?:${tremorColors})-(?:50|100|200|300|400|500|600|700|800|900|950)$`), variants: ["hover", "ui-selected"] },
  ],
  plugins: [require("@headlessui/tailwindcss")],
};
