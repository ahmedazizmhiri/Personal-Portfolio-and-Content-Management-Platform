import type { PropsWithChildren } from "react";

import { SiteShell } from "@/components/site/shell";

export const revalidate = 3600;

export default function SiteLayout({ children }: PropsWithChildren) {
  return <SiteShell>{children}</SiteShell>;
}
