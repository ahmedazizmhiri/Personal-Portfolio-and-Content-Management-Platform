"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { TrackedLink } from "@/components/analytics/tracked-link";
import { AnimationsButton } from "@/components/site/animations-button";
import { MobileMenu } from "@/components/site/mobile-menu";
import type { NavLink } from "@/lib/cms-types";
import {
  getPrimaryNavigationLinks,
  getResumeNavigationLink,
  isActivePath,
} from "@/lib/navigation";

export function Header({
  name,
  navLinks,
}: {
  name: string;
  navLinks: NavLink[];
}) {
  const pathname = usePathname();

  // Once the page moves below it, the header gets a background. The story
  // stands still while it is told, and moves only at its end.
  useEffect(() => {
    const root = document.documentElement;
    const story = document.querySelector(".story");
    const update = () => {
      const covered = story
        ? story.getBoundingClientRect().bottom < window.innerHeight - 24
        : window.scrollY > 24;
      root.toggleAttribute("data-scrolled", covered);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [pathname]);

  // The name already leads home.
  const links = getPrimaryNavigationLinks(navLinks).filter(
    (link) => link.href !== "/",
  );
  const resume = getResumeNavigationLink(navLinks);

  return (
    <header className="bar">
      <Link href="/" className="bar-name" aria-label={`${name}, home`}>
        {name}
      </Link>
      <nav className="bar-links" aria-label="Main navigation">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={
              isActivePath(pathname, link.href) ? "page" : undefined
            }
          >
            {link.title}
          </Link>
        ))}
        {resume ? (
          <TrackedLink
            href={resume.href}
            analyticsEvent={{
              event: "resume_view_click",
              cta_location: "navbar",
            }}
            aria-current={
              isActivePath(pathname, resume.href) ? "page" : undefined
            }
          >
            {resume.title}
          </TrackedLink>
        ) : null}
      </nav>
      <AnimationsButton />
      <MobileMenu navLinks={navLinks} pathname={pathname} />
    </header>
  );
}
