import type { PropsWithChildren } from "react";

import { AnalyticsConsentProvider } from "@/components/analytics/analytics-consent-provider";
import { DeferredAnalytics } from "@/components/analytics/deferred-analytics";
import { FlightCanvas } from "@/components/flight/flight-canvas";
import { JsonLd } from "@/components/seo/json-ld";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { ImageFallbackController } from "@/components/site/image-fallback-controller";
import { getPortfolioContent } from "@/lib/cms";
import { siteGraph } from "@/lib/seo/schema";
import { getStory } from "@/lib/story";

import "@/app/(site)/site.css";

const analyticsEnabled = process.env.VERCEL_ENV === "production";

/** Everything the public pages share: header, footer and the 3D sky behind them. */
export async function SiteShell({ children }: PropsWithChildren) {
  const content = await getPortfolioContent();
  const { profile, navLinks, socialLinks, experience, education } = content;

  return (
    <div className="site">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <AnalyticsConsentProvider
        analyticsEnabled={analyticsEnabled}
        gtmId={process.env.NEXT_PUBLIC_GTM_ID}
        clarityProjectId={process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID}
      >
        <JsonLd
          data={siteGraph(profile, socialLinks, { experience, education })}
        />
        <Header name={profile.name} navLinks={navLinks} />
        <FlightCanvas scenes={getStory(content).scenes} />
        {children}
        <Footer
          profile={profile}
          navLinks={navLinks}
          socialLinks={socialLinks}
        />
        <ImageFallbackController />
        <DeferredAnalytics enabled={analyticsEnabled} />
      </AnalyticsConsentProvider>
    </div>
  );
}
