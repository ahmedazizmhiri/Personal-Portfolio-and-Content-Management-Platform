import type { Metadata } from "next";
import type { PropsWithChildren } from "react";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: PropsWithChildren) {
  return (
    <div data-clarity-mask="true" className="cms min-h-screen bg-[#030014] font-sans text-white">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      {children}
    </div>
  );
}
