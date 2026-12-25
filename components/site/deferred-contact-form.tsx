"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const ContactForm = dynamic(
  () =>
    import("@/components/site/contact-form").then(
      (module) => module.ContactForm,
    ),
  {
    ssr: false,
    loading: () => (
      <p className="form-waiting" role="status">
        Preparing the form…
      </p>
    ),
  },
);

export const DeferredContactForm = ({ recipient }: { recipient: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" },
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef}>
      {shouldLoad ? (
        <ContactForm recipient={recipient} />
      ) : (
        <p className="form-waiting" role="status">
          Preparing the form…
        </p>
      )}
    </div>
  );
};
