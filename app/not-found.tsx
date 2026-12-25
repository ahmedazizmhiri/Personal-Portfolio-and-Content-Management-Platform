import type { Metadata } from "next";
import Link from "next/link";

import { PageHead } from "@/components/site/page-head";
import { SiteShell } from "@/components/site/shell";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <SiteShell>
      <main id="main-content" tabIndex={-1} className="page">
        <PageHead
          title="Page not found"
          lead="This address leads nowhere. The page may have moved, or never existed."
          scene="sky"
        >
          <p className="actions">
            <Link href="/" className="button">
              Return home
            </Link>
            <Link href="/projects" className="link">
              See the projects
            </Link>
          </p>
        </PageHead>
      </main>
    </SiteShell>
  );
}
