import type { ChapterContent } from "@/lib/cms-types";

/** Most characters per field. The texts stand beside a world, even on phones. */
export const chapterLimits = {
  place: 24,
  title: 60,
  body: 220,
  link: 40,
  opening: 90,
  button: 24,
} as const;

/** Below the name in the clouds. The CMS can replace both ("Home intro"). */
export const opening = {
  place: "Take-off",
  line: "I love tourism. I build the digital side of it.",
  button: "Take off",
} as const;

/**
 * The story of the home page, one world after the other. The site tells it
 * until there are chapters in the CMS ("Home story").
 */
export const story: ChapterContent[] = [
  {
    scene: "tunis",
    place: "Tunis",
    title: "I learn to make numbers speak",
    text: "Tunis, 2022. I study Business Intelligence at IHEC Carthage, and finish with 17.11 out of 20.",
    linkLabel: "",
    linkUrl: "",
  },
  {
    scene: "hotel",
    place: "The sea",
    title: "A first summer in a hotel",
    text: "2023, by the sea. I am an intern at El Mouradi, and I learn how a hotel works, number by number.",
    linkLabel: "",
    linkUrl: "",
  },
  {
    scene: "france",
    place: "France",
    title: "A barbershop opens online",
    text: "France, 2025. I build a website for Chic-Chac. About 30 clients book online in the first month.",
    linkLabel: "See the Chic-Chac project",
    linkUrl: "/projects/chic-chac-digital-transformation",
  },
  {
    scene: "sousse",
    place: "Sousse",
    title: "I teach a robot my job",
    text: "Sousse, 2025. I am hired to check hotel invoices by hand, four days for one hotel. My robot does a whole season for 40 hotels in seven.",
    linkLabel: "See the robot",
    linkUrl: "/projects/sunshine-rpa-commercial-rules-automation",
  },
  {
    scene: "return",
    place: "The hotels",
    title: "I come back to the hotels",
    text: "2026. Now I lead the digital projects of El Mouradi. The photos and videos of its 16 hotels live in one place, ready to share.",
    linkLabel: "See the Media Center",
    linkUrl: "/projects/el-mouradi-media-center",
  },
  {
    scene: "london",
    place: "London",
    title: "The UK needs some sunshine",
    text: "Since October 2026, I lead the relaunch of Just Sunshine, a British travel agency, with teams in the UK, Turkey and Tunisia.",
    linkLabel: "See the relaunch",
    linkUrl: "/projects/just-sunshine-uk-travel-agency-relaunch",
  },
  {
    scene: "world",
    place: "The world",
    title: "Next, the whole world",
    text: "I love tourism and I want to add value to it. In five years, I want to have travelled the world. Where do we go first?",
    linkLabel: "Write to me",
    linkUrl: "/contact",
  },
];
