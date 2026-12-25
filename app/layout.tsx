import type { Metadata, Viewport } from "next";
import type { PropsWithChildren } from "react";

import { displayFont, textFont } from "@/app/fonts";
import { ConsentBootstrap } from "@/components/analytics/consent-bootstrap";
import { siteConfig } from "@/config";
import { flightMode } from "@/lib/animations";

import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#a5429b",
  minimumScale: 1,
};
export const metadata: Metadata = siteConfig;

export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${textFont.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script
          // Chooses between the 3D view and still images before the first paint.
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.dataset.flight=(${flightMode.toString()})()`,
          }}
        />
        <ConsentBootstrap enabled={process.env.VERCEL_ENV === "production"} />
      </head>
      <body>{children}</body>
    </html>
  );
}
