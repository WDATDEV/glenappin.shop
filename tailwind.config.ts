import type { Config } from "tailwindcss";

/**
 * Tokens measured from https://glenappin.shop/ on 3 Dec 2026.
 *
 * The live theme sets html { font-size: 62.5% }, so its rem is 10px.
 * These values are converted to a 16px rem so Tailwind spacing stays intact.
 * Viewport slopes (vw) are unchanged.
 *
 * Colour sources:
 * - primary DEFAULT #bf7d00 — computed background of a.button.new-button
 * - primary.deep #b57a14 — computed background of the search icon button
 * - primary.bright #ffd64f — --bricks-color-primary
 * - neutral.950 #000000 — --primary / --text-dark, body text
 * - neutral.900 #111111 — search field background
 * - neutral.700 #292929 — announcement bar
 * - neutral.500 #404040 — --primary-dark
 * - neutral.200 #d9d9d9 — --primary-light
 * - neutral.50 #f2f2f2 — body background, --primary-ultra-light
 * - neutral.0 #ffffff — --text-light
 *
 * Container: --content-width is 128rem at 10px, which is 1280px (80rem).
 * Type: body scale is --text-xs … --text-xxl; heading scale is --h1 … --h6.
 */
const config = {
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#bf7d00",
          deep: "#b57a14",
          bright: "#ffd64f",
        },
        neutral: {
          0: "#ffffff",
          50: "#f2f2f2",
          100: "#e6e6e6",
          200: "#d9d9d9",
          500: "#404040",
          700: "#292929",
          900: "#111111",
          950: "#000000",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-dm-sans)",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        serif: [
          "var(--font-playfair)",
          "ui-serif",
          "Georgia",
          "serif",
        ],
      },
      fontSize: {
        "body-xs": [
          "clamp(0.75rem, 0.208333vw + 0.7083rem, 0.875rem)",
          { lineHeight: "1.5" },
        ],
        "body-s": [
          "clamp(0.875rem, 0.208333vw + 0.8333rem, 1rem)",
          { lineHeight: "1.5" },
        ],
        "body-m": ["clamp(1rem, 0vw + 1rem, 1rem)", { lineHeight: "1.5" }],
        "body-l": [
          "clamp(1.125rem, 0.208333vw + 1.0833rem, 1.25rem)",
          { lineHeight: "1.5" },
        ],
        "body-xl": [
          "clamp(1.25rem, 0.520833vw + 1.1458rem, 1.5625rem)",
          { lineHeight: "1.5" },
        ],
        "body-xxl": [
          "clamp(1.5625rem, 0.520833vw + 1.4583rem, 1.875rem)",
          { lineHeight: "1.5" },
        ],
        "heading-1": [
          "clamp(1.875rem, 1.875vw + 1.5rem, 3rem)",
          { lineHeight: "1.2" },
        ],
        "heading-2": [
          "clamp(1.5rem, 1.25vw + 1.25rem, 2.25rem)",
          { lineHeight: "1.2" },
        ],
        "heading-3": [
          "clamp(1.25rem, 0.416667vw + 1.1667rem, 1.5rem)",
          { lineHeight: "1.2" },
        ],
        "heading-4": [
          "clamp(1.125rem, 0.416667vw + 1.0417rem, 1.375rem)",
          { lineHeight: "1.2" },
        ],
        "heading-5": [
          "clamp(0.75rem, 0vw + 0.75rem, 0.75rem)",
          { lineHeight: "1.2" },
        ],
        "heading-6": [
          "clamp(0.6875rem, 0vw + 0.6875rem, 0.6875rem)",
          { lineHeight: "1.2" },
        ],
      },
      maxWidth: {
        container: "80rem",
      },
      spacing: {
        gutter: "1.25rem",
      },
    },
  },
} satisfies Config;

export default config;
