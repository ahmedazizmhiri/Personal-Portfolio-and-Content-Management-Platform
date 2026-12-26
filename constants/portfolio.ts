import { publicIdentity } from "@/lib/seo/config";

export type SkillItem = {
  name: string;
  iconKey?: string;
  iconColor?: string;
};

export type SkillCategory = {
  title: string;
  skills: Array<string | SkillItem>;
};

export type Project = {
  title: string;
  description: string;
  image: string;
  tags: string[];
};

export type Experience = {
  company: string;
  role: string;
  date: string;
  location: string;
  points: string[];
  iconBg: string;
  logo?: string;
  logoAlt?: string;
};

export type ResumeAsset = {
  title: string;
  pdfPath: string;
  docxPath: string;
  available: boolean;
};

const getProfileLabel = (value: string) => {
  const url = new URL(value);
  return `${url.hostname}${url.pathname}`.replace(/\/$/, "");
};

export const profile = {
  name: publicIdentity.name,
  initials: "AAM",
  avatarPath: "/profile/avatar.png",
  location: "Sousse, Tunisia",
  email: "mhiriaziz13@gmail.com",
  linkedIn: publicIdentity.linkedInUrl,
  linkedInLabel: getProfileLabel(publicIdentity.linkedInUrl),
  github: publicIdentity.githubUrl,
  githubLabel: getProfileLabel(publicIdentity.githubUrl),
  availability:
    "Open to selected freelance projects and building toward international full-time opportunities from 2027.",
  mainTitle: "Digital Transformation Project Manager",
  secondaryLine: "Digital Transformation for Travel & Tourism",
  tagline:
    "I take the problems hotels and travel agencies face every day and deliver the project, tool or analysis that solves them.",
  shortProfile:
    "Ahmed Aziz Mhiri is a Digital Transformation Project Manager at El Mouradi Hotels in Sousse, Tunisia. He delivers digital projects for hotels and travel agencies: automation, booking platforms, websites and analytics.",
  about:
    "I work on the digital side of tourism at El Mouradi Hotels in Tunisia, a group of 16 hotels. I also lead the relaunch of Just Sunshine, a UK travel agency.\n\n" +
    "Before that I ran IT and automation at Sunshine Holiday Group, where I built the workflow that checks invoices and bookings for 40 hotels and four travel agencies.",
  aboutFocus: [
    "Digital Transformation in Travel & Tourism",
    "Hotel Contracts, Rates & Bookings",
    "Process Automation",
    "Business Intelligence",
    "Digital Project Management",
  ],
} as const;

export const dynamicTitles = [
  "Digital Transformation Project Manager",
  "Travel & Hospitality Commercial Analyst",
  "Business Intelligence Analyst",
] as const;

export const navLinks = [
  {
    title: "Home",
    href: "/",
    navigationOrder: 0,
    showInNavigation: true,
    showInFooter: true,
    kind: "link",
  },
  {
    title: "Projects",
    href: "/projects",
    navigationOrder: 10,
    showInNavigation: true,
    showInFooter: true,
    kind: "link",
  },
  {
    title: "Experience",
    href: "/experience",
    navigationOrder: 20,
    showInNavigation: true,
    showInFooter: true,
    kind: "link",
  },
  {
    title: "Expertise",
    href: "/expertise",
    navigationOrder: 30,
    showInNavigation: true,
    showInFooter: true,
    kind: "link",
  },
  {
    title: "About",
    href: "/about",
    navigationOrder: 40,
    showInNavigation: true,
    showInFooter: true,
    kind: "link",
  },
  {
    title: "Contact",
    href: "/contact",
    navigationOrder: 50,
    showInNavigation: true,
    showInFooter: true,
    kind: "link",
  },
  {
    title: "Resume",
    href: "/resume",
    navigationOrder: 60,
    showInNavigation: true,
    showInFooter: true,
    kind: "resume",
  },
  {
    title: "Education",
    href: "/education",
    navigationOrder: 70,
    showInNavigation: false,
    showInFooter: true,
    kind: "link",
  },
  {
    title: "Certifications",
    href: "/certifications",
    navigationOrder: 80,
    showInNavigation: false,
    showInFooter: true,
    kind: "link",
  },
  {
    title: "Volunteering",
    href: "/about#volunteering",
    navigationOrder: 90,
    showInNavigation: false,
    showInFooter: true,
    kind: "link",
  },
] as const;
