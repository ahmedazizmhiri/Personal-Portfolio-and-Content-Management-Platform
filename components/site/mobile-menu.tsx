"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { TrackedLink } from "@/components/analytics/tracked-link";
import type { NavLink } from "@/lib/cms-types";
import {
  getPrimaryNavigationLinks,
  getResumeNavigationLink,
  isActivePath,
} from "@/lib/navigation";

export function MobileMenu({
  navLinks,
  pathname,
}: {
  navLinks: NavLink[];
  pathname: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const links = getPrimaryNavigationLinks(navLinks);
  const resume = getResumeNavigationLink(navLinks);

  const close = useCallback(() => {
    setIsOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    menuRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      close();
    };
    const desktop = window.matchMedia("(min-width: 60rem)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) close();
    };
    document.addEventListener("keydown", handleEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [close, isOpen]);

  return (
    <div className="menu">
      <button
        ref={triggerRef}
        type="button"
        className="menu-toggle"
        aria-expanded={isOpen}
        aria-controls="mobile-navigation"
        aria-label="Toggle navigation"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
      >
        <span aria-hidden="true" />
      </button>

      {isOpen ? (
        <div className="menu-layer">
          <button
            type="button"
            aria-label="Close navigation"
            className="menu-backdrop"
            onClick={close}
          />
          <div
            ref={menuRef}
            id="mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="menu-panel"
            onKeyDown={(event) => {
              if (event.key !== "Tab") return;
              const items =
                menuRef.current?.querySelectorAll<HTMLElement>("a[href]");
              if (!items?.length) return;
              const first = items[0];
              const last = items[items.length - 1];
              if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
              }
            }}
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={
                  isActivePath(pathname, link.href) ? "page" : undefined
                }
                onClick={close}
              >
                {link.title}
              </Link>
            ))}
            {resume ? (
              <TrackedLink
                href={resume.href}
                analyticsEvent={{
                  event: "resume_view_click",
                  cta_location: "mobile_navigation",
                }}
                aria-current={
                  isActivePath(pathname, resume.href) ? "page" : undefined
                }
                onClick={close}
              >
                {resume.title}
              </TrackedLink>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
