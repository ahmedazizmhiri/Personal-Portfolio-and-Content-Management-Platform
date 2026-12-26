import localFont from "next/font/local";

/**
 * Headings: Anybody, drawn after the space-age typefaces of the 1960s. Its
 * width can change: large titles are set a little wider than small ones.
 */
export const displayFont = localFont({
  src: "./anybody-variable.woff2",
  weight: "100 900",
  variable: "--font-display",
  display: "swap",
  preload: true,
  declarations: [{ prop: "font-stretch", value: "50% 150%" }],
  fallback: ["Eurostile", "Arial", "sans-serif"],
});

/** Text: B612, made for reading on aircraft cockpit screens. */
export const textFont = localFont({
  src: [
    { path: "./b612-regular.woff2", weight: "400" },
    { path: "./b612-bold.woff2", weight: "700" },
  ],
  variable: "--font-text",
  display: "swap",
  preload: true,
  fallback: ["Verdana", "sans-serif"],
});
