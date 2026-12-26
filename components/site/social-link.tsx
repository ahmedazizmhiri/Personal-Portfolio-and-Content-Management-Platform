import { TrackedLink } from "@/components/analytics/tracked-link";
import type { AnalyticsEvent } from "@/lib/analytics/events";
import type { SocialLinkContent } from "@/lib/cms-types";
import {
  getSocialLinkAnalyticsEvent,
  isMailtoLink,
  type SocialLinkLocation,
} from "@/lib/social-links";

export function SocialLink({
  link,
  location,
}: {
  link: SocialLinkContent;
  location: SocialLinkLocation;
}) {
  const mail = isMailtoLink(link.url);
  const address = mail
    ? decodeURIComponent(link.url.slice("mailto:".length))
    : "";
  const event = getSocialLinkAnalyticsEvent(link, location);
  const events: AnalyticsEvent[] =
    mail && location === "footer"
      ? [
          event,
          {
            event: "contact_cta_click",
            cta_location: "footer",
            cta_label: "footer_email_contact",
          },
        ]
      : [event];

  return (
    <TrackedLink
      href={link.url}
      analyticsEvent={events}
      aria-label={mail ? `Email ${address}` : `${link.label} profile`}
      {...(mail ? {} : { target: "_blank", rel: "noreferrer noopener" })}
      data-social-link-slug={link.slug}
      data-social-link-group={link.group}
      data-social-link-location={location}
    >
      {mail ? address : link.label}
    </TrackedLink>
  );
}
