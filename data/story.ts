import type { StopId } from "@/components/flight/route";

export type Chapter = {
  id: StopId;
  /** Name of the stop on the route. */
  label: string;
  title: string;
  text: string;
  link?: { href: string; label: string };
  /** On which side the text stands. The world takes the other one. */
  side: "left" | "right";
};

/**
 * The story of the home page, one world after the other.
 *
 * Titles, texts and links can be changed in the CMS: add a "Custom cards"
 * block with the "flight" layout to the home page, with one card per stop, in
 * this order.
 */
export const story: Chapter[] = [
  {
    id: "tunis",
    label: "Tunis",
    side: "left",
    title: "I learn to make numbers speak",
    text: "Tunis, 2022. I study Business Intelligence at IHEC Carthage, and finish with 17.11 out of 20.",
  },
  {
    id: "hotel",
    label: "The sea",
    side: "right",
    title: "A first summer in a hotel",
    text: "2023, by the sea. I am an intern at El Mouradi, and I learn how a hotel works, number by number.",
  },
  {
    id: "france",
    label: "France",
    side: "left",
    title: "A barbershop opens online",
    text: "France, 2025. I build a website for Chic-Chac. About 30 clients book online in the first month.",
    link: {
      href: "/projects/chic-chac-digital-transformation",
      label: "See the Chic-Chac project",
    },
  },
  {
    id: "sousse",
    label: "Sousse",
    side: "right",
    title: "I teach a robot my job",
    text: "Sousse, 2025. I am hired to check hotel invoices by hand, four days for one hotel. My robot does a whole season for 40 hotels in seven.",
    link: {
      href: "/projects/sunshine-rpa-commercial-rules-automation",
      label: "See the robot",
    },
  },
  {
    id: "return",
    label: "The hotels",
    side: "left",
    title: "I come back to the hotels",
    text: "2026. Now I lead the digital projects of El Mouradi. The photos and videos of its 16 hotels live in one place, ready to share.",
    link: {
      href: "/projects/el-mouradi-media-center",
      label: "See the Media Center",
    },
  },
  {
    id: "london",
    label: "London",
    side: "right",
    title: "The UK needs some sunshine",
    text: "Since October 2026, I lead the relaunch of Just Sunshine, a British travel agency, with teams in the UK, Turkey and Tunisia.",
    link: {
      href: "/projects/just-sunshine-uk-travel-agency-relaunch",
      label: "See the relaunch",
    },
  },
  {
    id: "world",
    label: "The world",
    side: "left",
    title: "Next, the whole world",
    text: "I love tourism and I want to add value to it. In five years, I want to have travelled the world. Where do we go first?",
    link: { href: "/contact", label: "Write to me" },
  },
];

export const opening = {
  id: "takeoff",
  label: "Take-off",
  title: "I love tourism. I build the digital side of it.",
  action: "Take off",
} as const;
