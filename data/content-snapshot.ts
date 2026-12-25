import type { Row } from "@/lib/firebase/database";

/**
 * Committed copy of the published content, in the same shape as the CMS
 * collections.
 *
 * It is used only when the CMS cannot be read and no earlier page exists:
 * previews and tests without credentials, and a deployment made while the
 * database is unavailable. The CMS stays the source of truth.
 */
const updatedAt = "2026-12-25T15:00:00.000Z";

const blob =
  "https://snoaxq7unxqxzvx3.public.blob.vercel-storage.com";
const owner = "446d31a7-52a0-4c06-b71f-6016804a47c0";
const socialImage = `${blob}/public-assets/${owner}/de459c66-c503-43ec-a944-ec3c05e40d3d.jpg`;

const published = (prefix: string, rows: Row[]): Row[] =>
  rows.map((row, index) => ({
    id: `${prefix}-${index + 1}`,
    sort_order: index,
    published: true,
    updated_at: updatedAt,
    ...row,
  }));

const skillGroups: Record<string, string[]> = {
  "Automation & Operations": [
    "Hotel Contracts & Rates",
    "Booking Reconciliation",
    "Invoice Control",
    "Hotel Budget Control",
    "Digital Project Management",
    "Agile & Scrum",
    "UiPath",
    "Process Automation",
    "Business Rules Automation",
  ],
  "Data & Business Intelligence": [
    "Commercial Analytics",
    "KPI Analysis",
    "Business Intelligence",
    "Data Visualization",
    "Financial Reporting",
    "Excel",
  ],
  "Marketing & Customer Growth": [
    "Digital Marketing",
    "Customer Journey",
    "Local SEO",
    "Email Marketing",
    "Paid Social",
    "E-Commerce",
  ],
  "Big Data & AI — Academic & Applied": [
    "Machine Learning",
    "Applied AI",
    "RAG",
    "Python",
    "NoSQL",
  ],
  "Technical Stack": [
    "Next.js",
    "PostgreSQL",
    "Supabase",
    "Firebase",
    "REST APIs",
    "Angular",
    "Spring Boot",
    "Docker",
  ],
};

type ProjectSeed = {
  slug: string;
  title: string;
  summary: string;
  type: string;
  role: string;
  tags: string[];
  tools: string[];
  cover: string;
  featured?: boolean;
  createdAt?: string;
  seoTitle: string;
  sections: Array<[title: string, body: string, bullets?: string[]]>;
};

const projectSeeds: ProjectSeed[] = [
  {
    slug: "sunshine-rpa-commercial-rules-automation",
    title: "Sunshine RPA and Commercial Rules Automation",
    summary:
      "A workflow that checks hotel invoices and bookings against contract rules, for 40 hotels and four travel agencies.",
    type: "Process automation",
    role: "Sole contributor",
    tags: ["Hotels", "Travel agencies", "Invoice control"],
    tools: ["UiPath", "Business rules", "Reporting"],
    cover: "/projects/sunshine-rpa-commercial-rules-automation-cover.webp",
    featured: true,
    seoTitle: "Hotel Invoice and Booking Control with UiPath",
    sections: [
      [
        "The problem",
        "Checking one hotel, for one agency, over one month took four working days. There were 40 hotels and four agencies to check.",
      ],
      [
        "What I built",
        "I designed and ran the whole workflow. It compares every invoice with the booking and the hotel's contract, then lists what does not match.",
        [
          "Rates, supplements, discounts and special offers written as rules",
          "Invoices compared with bookings, line by line",
          "Uncertain cases sent to a person before anything is delivered",
        ],
      ],
      [
        "The result",
        "A full season across all 40 hotels and four agencies now takes about seven days.",
      ],
    ],
  },
  {
    slug: "just-sunshine-uk-travel-agency-relaunch",
    title: "Just Sunshine — UK Travel Agency Relaunch",
    summary:
      "The relaunch of a UK travel agency, led from Tunisia with teams in three countries.",
    type: "Project management",
    role: "Project Lead",
    tags: ["Travel agency", "UK market", "Hotel offers"],
    tools: ["Agile & Scrum", "Commercial strategy"],
    cover: socialImage,
    featured: true,
    createdAt: "2026-10-01T00:00:00.000Z",
    seoTitle: "Relaunching a UK Travel Agency from Tunisia",
    sections: [
      [
        "The starting point",
        "I have led the relaunch since October 2026. The first step was to restart the project on a sounder footing.",
      ],
      [
        "What I do",
        "I coordinate the teams and keep the commercial side and the technical side moving together.",
        [
          "Teams in the UK, Turkey and Tunisia",
          "Commercial strategy with financial management",
          "Offers for the UK market with hotel sales teams",
        ],
      ],
      ["Where it stands", "The agency's website is live. The relaunch continues."],
    ],
  },
  {
    slug: "el-mouradi-media-center",
    title: "El Mouradi Media Center — Hotel Media Platform",
    summary:
      "One place for the photos and videos of a 16-hotel group, easy to search and share from a phone.",
    type: "Hotel media platform",
    role: "Digital Transformation Project Manager",
    tags: ["Hotels", "Media library", "Mobile first"],
    tools: ["Next.js", "PostgreSQL", "Supabase", "Docker"],
    cover: `${blob}/project-images/${owner}/21619214-a188-4074-a87f-8335f77d9e28.jpg`,
    featured: true,
    createdAt: "2026-11-01T00:00:00.000Z",
    seoTitle: "A Media Library for 16 El Mouradi Hotels",
    sections: [
      [
        "The problem",
        "Every hotel adds photos and videos, and partners need them fast. The original files are heavy and were slow to browse.",
      ],
      [
        "What I delivered",
        "I led the redesign: user experience, features, access rules and testing.",
        [
          "A mobile-first library with grid and list views",
          "Filters that adapt to what is in the library",
          "Selecting many files at once, by mouse or long press",
          "Secure sharing with partners",
        ],
      ],
      [
        "The result",
        "Completed in December 2026. It is an internal tool, so there is no public demo.",
      ],
    ],
  },
  {
    slug: "tunisia-excursion-booking-platform",
    title: "TuniCulture — Tunisia Excursion Booking Platform",
    summary:
      "A booking platform for excursions in Tunisia, with a dashboard to manage reservations.",
    type: "Booking platform",
    role: "Freelance project",
    tags: ["Excursions", "Online booking", "Dashboard"],
    tools: ["Firebase", "Dashboard"],
    cover: "/projects/tunisia-excursion-booking-platform-cover.webp",
    featured: true,
    seoTitle: "Booking Platform for Excursions in Tunisia",
    sections: [
      ["For travellers", "A clear path from choosing an excursion to booking it."],
      [
        "For the organiser",
        "A private dashboard to follow the activity.",
        [
          "Reservation statuses, search and filters",
          "Key figures at a glance",
          "Secure access",
        ],
      ],
    ],
  },
  {
    slug: "chic-chac-digital-transformation",
    title: "Chic-Chac Digital Transformation and Data-Driven Marketing",
    summary:
      "A website, online booking and local SEO for a men's barbershop in France.",
    type: "Digital marketing",
    role: "Freelance consultant",
    tags: ["Online booking", "Local SEO", "Small business"],
    tools: ["Website", "Google Search", "Planity"],
    cover: "/projects/chic-chac-digital-transformation-cover.webp",
    featured: true,
    seoTitle: "Online Booking and Local SEO for a Barbershop",
    sections: [
      [
        "What I did",
        "I gave the shop a digital front door and made it easy to find nearby.",
        [
          "A website with online booking",
          "Local SEO and customer communication",
          "A partnership with Planity to simplify appointments",
        ],
      ],
      [
        "The result",
        "More than 3,000 Google Search impressions in 90 days, and about 30 online bookings in the first month.",
      ],
    ],
  },
  {
    slug: "vermeg-ai-ready-e-learning-platform",
    title: "SkillHub — VERMEG AI-Ready E-Learning Prototype",
    summary:
      "An e-learning prototype for VERMEG, with a chatbot that answers from internal documents.",
    type: "AI prototype",
    role: "Contributor in a two-person team",
    tags: ["E-learning", "Chatbot", "Team project"],
    tools: ["Angular", "Spring Boot", "Ollama", "RAG"],
    cover: "/projects/vermeg-ai-ready-e-learning-platform-cover.webp",
    featured: true,
    seoTitle: "E-Learning Prototype with a Local AI Chatbot",
    sections: [
      [
        "My part",
        "We were two interns. I developed the chatbot and some of the application services.",
        [
          "Answers drawn from PDF and CSV files",
          "An AI model that runs locally, so documents stay inside",
          "Protection against prompt injection and malicious files",
        ],
      ],
      ["Where it stands", "A prototype. It was not put into production."],
    ],
  },
  {
    slug: "personal-portfolio-platform",
    title:
      "Ahmed Aziz Mhiri — Personal Portfolio and Content Management Platform",
    summary: "This website, and the content management system behind it.",
    type: "Website and CMS",
    role: "Owner and developer",
    tags: ["Website", "CMS", "SEO"],
    tools: ["Next.js", "TypeScript", "Firebase"],
    cover: "/projects/personal-portfolio-platform-cover.webp",
    seoTitle: "A Portfolio Website with Its Own CMS",
    sections: [
      [
        "What it does",
        "Every page, project and CV on this site is edited in a private CMS.",
        [
          "Drafts, version history and media library",
          "Sign-in protected by an authenticator app",
          "Pages refreshed only when the content changes",
        ],
      ],
    ],
  },
  {
    slug: "university-chatbot-student-services",
    title: "University Chatbot for Student Services — IHEC Hackathon",
    summary:
      "A chatbot that answers students' questions about university services, built at a hackathon.",
    type: "AI prototype",
    role: "Co-developer",
    tags: ["Chatbot", "Hackathon", "Data protection"],
    tools: ["Python", "Ollama", "RAG"],
    cover: "/projects/university-chatbot-student-services-cover.webp",
    seoTitle: "A Student Services Chatbot for IHEC Carthage",
    sections: [
      [
        "What it does",
        "Students and staff ask a question and get an answer from university documents. The model runs locally to protect their data.",
      ],
      ["Where it stands", "A hackathon prototype."],
    ],
  },
  {
    slug: "library-management-full-stack-application",
    title: "Library Management Full-Stack Application",
    summary:
      "A web application to manage a library's catalogue and loans, built during an internship at ArabSoft.",
    type: "Web application",
    role: "Full-stack intern",
    tags: ["Internship", "Web application"],
    tools: ["Angular", "Spring Boot", "REST APIs"],
    cover: "/projects/library-management-full-stack-application-cover.webp",
    seoTitle: "A Library Management Web Application",
    sections: [
      [
        "What it does",
        "Add, edit, delete and search books, and follow who borrowed what.",
      ],
    ],
  },
];

const projects: Row[] = projectSeeds.map((seed, index) => ({
  id: `project-${index + 1}`,
  slug: seed.slug,
  title: seed.title,
  type: seed.type,
  role: seed.role,
  summary: seed.summary,
  description: seed.summary,
  cover_image_url: seed.cover,
  tags: seed.tags,
  tools: seed.tools,
  featured: seed.featured === true,
  published: true,
  status: "published",
  deletion_status: "active",
  home_featured_order: seed.featured ? index + 1 : null,
  projects_page_order: index + 1,
  sort_order: index + 1,
  seo_title: seed.seoTitle,
  seo_description: seed.summary,
  open_graph_image: "",
  created_at: seed.createdAt ?? "2026-08-14T00:00:00.000Z",
  updated_at: updatedAt,
}));

const projectSections: Row[] = projectSeeds.flatMap((seed, projectIndex) =>
  seed.sections.map(([title, body, bullets = []], index) => ({
    id: `project-${projectIndex + 1}-section-${index + 1}`,
    project_id: `project-${projectIndex + 1}`,
    title,
    body,
    bullets,
    sort_order: (index + 1) * 10,
    section_type: "rich_text",
    layout_variant: "default",
    is_visible: true,
    is_archived: false,
    created_at: updatedAt,
    updated_at: updatedAt,
  })),
);

type PageSeed = {
  key: string;
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  navigation: boolean;
  sections: Row[];
};

const pageSeeds: PageSeed[] = [
  {
    key: "home",
    slug: "/",
    title: "Home",
    seoTitle: "Ahmed Aziz Mhiri | Digital Transformation for Travel & Tourism",
    seoDescription:
      "Ahmed Aziz Mhiri leads digital projects for hotels and travel agencies from Sousse, Tunisia: automation, booking platforms, websites and analytics.",
    navigation: true,
    sections: [
      {
        section_type: "hero",
        title: "Ahmed Aziz Mhiri",
        subtitle:
          "I take the problems hotels and travel agencies face every day and deliver the project, tool or analysis that solves them.",
      },
      { section_type: "featured_projects", title: "Projects" },
      { section_type: "experience_list", title: "Experience" },
      { section_type: "skills", title: "Expertise" },
      { section_type: "certifications_grid", title: "Certifications" },
      {
        section_type: "cta",
        title: "Have a digital project in travel or hospitality?",
        description:
          "I take on selected freelance projects, and I am looking for a full-time role abroad from 2027.",
        cta_label: "Contact me",
        cta_href: "/contact",
      },
    ],
  },
  {
    key: "projects",
    slug: "/projects",
    title: "Projects",
    seoTitle: "Digital Projects for Hotels & Travel Agencies",
    seoDescription:
      "Nine digital projects by Ahmed Aziz Mhiri: hotel invoice control, a UK travel agency relaunch, a hotel media library, an excursion booking platform and more.",
    navigation: true,
    sections: [{ section_type: "projects_grid", title: "Projects" }],
  },
  {
    key: "experience",
    slug: "/experience",
    title: "Experience",
    seoTitle: "Experience in Hotels, Travel Agencies & Digital Projects",
    seoDescription:
      "The career of Ahmed Aziz Mhiri: El Mouradi Hotels, Sunshine Holiday Group, freelance work in Tunisia and France, and internships at VERMEG and ArabSoft.",
    navigation: true,
    sections: [
      {
        section_type: "experience_list",
        title: "Experience",
        layout_variant: "timeline",
      },
    ],
  },
  {
    key: "expertise",
    slug: "/expertise",
    title: "Expertise",
    seoTitle: "Expertise in Hotel Operations, Automation & Analytics",
    seoDescription:
      "What Ahmed Aziz Mhiri works with: hotel contracts and rates, booking and invoice control, process automation, business intelligence, digital marketing and applied AI.",
    navigation: true,
    sections: [{ section_type: "skills", title: "Expertise" }],
  },
  {
    key: "about",
    slug: "/about",
    title: "About",
    seoTitle: "About Ahmed Aziz Mhiri, Digital Transformation Project Manager",
    seoDescription:
      "Ahmed Aziz Mhiri is a Digital Transformation Project Manager at El Mouradi Hotels in Sousse, Tunisia. He works on the digital side of travel and tourism.",
    navigation: true,
    sections: [
      {
        section_type: "rich_text",
        title:
          "I turn the daily problems of hotels and travel agencies into digital projects people use.",
        description:
          "I work on the digital side of tourism at El Mouradi Hotels in Tunisia, a group of 16 hotels. I also lead the relaunch of Just Sunshine, a UK travel agency, with teams in the UK, Turkey and Tunisia.\n\n"
          + "Before that I ran IT and automation at Sunshine Holiday Group. I built the workflow that checks invoices and bookings for 40 hotels and four travel agencies.\n\n"
          + "I know contracts, rates, offers and bookings from the inside. Business intelligence, automation and AI help me make that work faster.",
      },
      { section_type: "volunteering", title: "Volunteering" },
    ],
  },
  {
    key: "contact",
    slug: "/contact",
    title: "Contact",
    seoTitle: "Contact Ahmed Aziz Mhiri about a Hotel or Travel Project",
    seoDescription:
      "Write to Ahmed Aziz Mhiri about a digital project for a hotel or a travel agency, a freelance mission or a full-time role.",
    navigation: true,
    sections: [
      {
        section_type: "cta",
        title: "Contact",
        description:
          "Tell me about your hotel or travel project, or the role you want to fill.",
      },
    ],
  },
  {
    key: "resume",
    slug: "/resume",
    title: "CV",
    seoTitle: "CV of Ahmed Aziz Mhiri in English and French",
    seoDescription:
      "Download the CV of Ahmed Aziz Mhiri, Digital Transformation Project Manager in travel and tourism. English and French, PDF and Word.",
    navigation: true,
    sections: [
      {
        section_type: "rich_text",
        title: "CV",
        description: "Two pages, in English or French.",
      },
    ],
  },
  {
    key: "education",
    slug: "/education",
    title: "Education",
    seoTitle: "Education in Business Intelligence & Big Data",
    seoDescription:
      "Ahmed Aziz Mhiri studies Big Data Analytics and E-Commerce (Master's) at IHEC Carthage, after a Bachelor's in Business Intelligence with an average of 17.11/20.",
    navigation: false,
    sections: [
      {
        section_type: "custom_cards",
        title: "Education",
        layout_variant: "grid-2",
        items: [
          {
            title: "Master's in Big Data Analytics & E-Commerce",
            subtitle: "IHEC Carthage, 2025 to 2027",
            description:
              "Big data, machine learning, artificial intelligence, NoSQL databases and e-commerce.",
          },
          {
            title: "Bachelor's in Business Intelligence",
            subtitle: "IHEC Carthage, 2022 to 2025",
            description:
              "Overall average of 17.11/20. Final-year project graded 19.5/20. Mention Excellent.",
          },
        ],
      },
    ],
  },
  {
    key: "certifications",
    slug: "/certifications",
    title: "Certifications",
    seoTitle: "Certifications in Agile, Scrum & Digital Marketing",
    seoDescription:
      "Certifications of Ahmed Aziz Mhiri: Agile Project Management and Scrum, Fundamentals of Digital Marketing by Google, and the IHEC Code Lab hackathon.",
    navigation: false,
    sections: [
      { section_type: "certifications_grid", title: "Certifications" },
    ],
  },
];

const navigationOrder: Record<string, number> = {
  home: 0,
  projects: 10,
  experience: 20,
  expertise: 30,
  about: 40,
  contact: 50,
  resume: 60,
  education: 70,
  certifications: 80,
};

const pages: Row[] = pageSeeds.map((seed) => ({
  id: `page-${seed.key}`,
  page_key: seed.key,
  title: seed.title,
  slug: seed.slug,
  seo_title: seed.seoTitle,
  seo_description: seed.seoDescription,
  open_graph_title: seed.seoTitle,
  open_graph_description: seed.seoDescription,
  open_graph_image: socialImage,
  navigation_label: seed.title,
  navigation_order: navigationOrder[seed.key],
  show_in_navigation: seed.navigation,
  show_in_footer: true,
  is_published: true,
  updated_at: updatedAt,
}));

const pageSections: Row[] = pageSeeds.flatMap((seed) =>
  seed.sections.map(({ items: _items, ...section }, index) => ({
    id: `page-${seed.key}-section-${index + 1}`,
    page_id: `page-${seed.key}`,
    title: "",
    subtitle: "",
    description: "",
    cta_label: "",
    cta_href: "",
    secondary_cta_label: "",
    secondary_cta_href: "",
    display_order: index * 10,
    layout_variant: "default",
    is_visible: true,
    is_archived: false,
    updated_at: updatedAt,
    ...section,
  })),
);

const pageSectionItems: Row[] = pageSeeds.flatMap((seed) =>
  seed.sections.flatMap((section, sectionIndex) =>
    ((section.items ?? []) as Row[]).map((item, index) => ({
      id: `page-${seed.key}-item-${sectionIndex + 1}-${index + 1}`,
      page_section_id: `page-${seed.key}-section-${sectionIndex + 1}`,
      display_order: index,
      is_visible: true,
      updated_at: updatedAt,
      ...item,
    })),
  ),
);

export const contentSnapshot: Record<string, Row[]> = {
  profile: published("profile", [
    {
      full_name: "Ahmed Aziz Mhiri",
      initials: "AAM",
      headline: "Digital Transformation Project Manager",
      secondary_line: "Digital Transformation for Travel & Tourism",
      tagline:
        "I take the problems hotels and travel agencies face every day and deliver the project, tool or analysis that solves them.",
      location: "Sousse, Tunisia",
      email: "mhiriaziz13@gmail.com",
      linkedin_url: "https://linkedin.com/in/ahmed-aziz-mhiri",
      linkedin_label: "linkedin.com/in/ahmed-aziz-mhiri",
      github_url: "https://github.com/ahmedazizmhiri",
      github_label: "github.com/ahmedazizmhiri",
      avatar_url: "/profile/avatar.png",
      availability:
        "Open to selected freelance projects and building toward international full-time opportunities from 2027.",
      short_bio:
        "Ahmed Aziz Mhiri is a Digital Transformation Project Manager at El Mouradi Hotels in Sousse, Tunisia. He delivers digital projects for hotels and travel agencies: automation, booking platforms, websites and analytics.",
      about_text:
        "I work on the digital side of tourism at El Mouradi Hotels in Tunisia, a group of 16 hotels.",
      about_focus: [
        "Digital Transformation in Travel & Tourism",
        "Hotel Contracts, Rates & Bookings",
        "Process Automation",
        "Business Intelligence",
        "Digital Project Management",
      ],
    },
  ]),
  hero: published("hero", [
    {
      eyebrow: "",
      title: "Ahmed Aziz Mhiri",
      subtitle: "Digital Transformation for Travel & Tourism",
      tagline:
        "I take the problems hotels and travel agencies face every day and deliver the project, tool or analysis that solves them.",
      dynamic_titles: ["Digital Transformation Project Manager"],
      primary_cta_label: "See the projects",
      primary_cta_href: "/projects",
      secondary_cta_label: "Get my CV",
      secondary_cta_href: "/resume",
    },
  ]),
  about: published("about", [
    {
      title:
        "I turn the daily problems of hotels and travel agencies into digital projects people use.",
      body: "I work on the digital side of tourism at El Mouradi Hotels in Tunisia, a group of 16 hotels.",
      highlights: [
        "Travel & Tourism Operations",
        "Digital Transformation & Automation",
        "Commercial Analytics & Business Intelligence",
      ],
      avatar_url: "/profile/avatar.png",
    },
  ]),
  skills: published(
    "skill",
    Object.entries(skillGroups).flatMap(([category, names]) =>
      names.map((name) => ({ name, category })),
    ),
  ),
  projects,
  project_sections: projectSections,
  project_section_items: [],
  project_media: [],
  project_slug_history: [],
  experience: published("experience", [
    {
      company: "El Mouradi Hotels",
      role: "Digital Transformation Project Manager",
      location: "Sousse, Tunisia",
      start_date: "Jul 2026",
      end_date: "Present",
      logo_url: "/companies/el-mouradi.png",
      points: [
        "Lead digital transformation and connectivity projects for the group's hotels and travel operations.",
        "Redesigned the Media Center, the group's photo and video library.",
        "Contribute to the new websites of the group's 16 hotels.",
      ],
    },
    {
      company: "Sunshine Holiday Group",
      role: "Project Lead, Just Sunshine (UK Travel Agency)",
      location: "UK project led from Tunisia",
      start_date: "Oct 2026",
      end_date: "Present",
      points: [
        "Lead the relaunch of a UK travel agency with teams in the UK, Turkey and Tunisia.",
        "Work on commercial strategy and on hotel offers for the UK market.",
      ],
    },
    {
      company: "Sunshine Holiday Group",
      role: "Head of IT Services | Process Automation & Business Systems",
      location: "Sousse, Tunisia",
      start_date: "Jul 2025",
      end_date: "Jul 2026",
      points: [
        "Built the workflow that checks invoices, bookings and commercial rules for 40 hotels and four travel agencies.",
        "Supervised the ERP change of four travel agencies.",
      ],
    },
    {
      company: "Maison Salina",
      role: "Freelance Commercial & Digital Marketing Manager",
      location: "Sousse, Tunisia",
      start_date: "Apr 2025",
      end_date: "Sep 2025",
      logo_url: "/companies/maison-salina.png",
      points: [
        "Commercial planning, digital marketing, partnerships and online visibility.",
      ],
    },
    {
      company: "Chic-Chac",
      role: "Freelance Digital Transformation & Data-Driven Marketing Consultant",
      location: "Noisy-le-Grand, France",
      start_date: "Feb 2025",
      end_date: "Jul 2025",
      logo_url: "/companies/chicchac.png",
      points: [
        "Website with online booking, local SEO and customer communication for a men's barbershop.",
      ],
    },
    {
      company: "VERMEG",
      role: "AI & Full-Stack Development Intern",
      location: "Tunis, Tunisia",
      start_date: "Feb 2025",
      end_date: "May 2025",
      logo_url: "/companies/vermeg.png",
      points: [
        "Developed the chatbot of an e-learning prototype, in a team of two.",
      ],
    },
    {
      company: "El Mouradi Club Kantaoui",
      role: "Management Controller",
      location: "Sousse, Tunisia",
      start_date: "Jul 2024",
      end_date: "Sep 2024",
      logo_url: "/companies/el-mouradi.png",
      points: [
        "Daily management-control reports: occupancy, costs, revenue and budget variances.",
      ],
    },
    {
      company: "ArabSoft",
      role: "Full-Stack Development Intern",
      location: "Tunis, Tunisia",
      start_date: "Jun 2024",
      end_date: "Aug 2024",
      logo_url: "/companies/arab-soft.png",
      points: ["Built a library-management web application."],
    },
    {
      company: "El Mouradi Hotels",
      role: "Management Control Intern",
      location: "Sousse, Tunisia",
      start_date: "Jun 2023",
      end_date: "Sep 2023",
      logo_url: "/companies/el-mouradi.png",
      points: [
        "Analysed expenses, operating indicators and budget variances in a five-star hotel.",
      ],
    },
  ]),
  education: published("education", [
    {
      institution: "IHEC Carthage",
      degree: "Master's in Big Data Analytics & E-Commerce",
      start_date: "Oct 2025",
      end_date: "Jun 2027",
      status: "In progress",
      location: "Carthage, Tunisia",
    },
    {
      institution: "IHEC Carthage",
      degree: "Bachelor's in Business Intelligence",
      start_date: "Jan 2022",
      end_date: "Jun 2025",
      status:
        "Overall average 17.11/20, final-year project 19.5/20, Mention Excellent",
      location: "Carthage, Tunisia",
    },
  ]),
  certifications: published("certification", [
    {
      name: "Agile Project Management & Scrum Framework",
      issuer: "YET Consulting & Innov",
      date: "October 2026",
      tags: ["Agile", "Scrum"],
    },
    {
      name: "IHEC Code Lab 2024, certificate of participation",
      issuer: "HEC Finance Academy",
      date: "January 2025",
      tags: ["Hackathon"],
    },
    {
      name: "Fundamentals of Digital Marketing",
      issuer: "Google Digital Garage",
      date: "September 2022",
      tags: ["Digital marketing"],
    },
  ]),
  resumes: published("resume", [
    {
      label: "English CV",
      variant: "english-professional-cv",
      pdf_url: "/cv/Ahmed_Aziz_Mhiri_CV_EN.pdf",
      docx_url: "/cv/Ahmed_Aziz_Mhiri_CV_EN.docx",
    },
    {
      label: "French CV",
      variant: "french-cv",
      pdf_url: "/cv/Ahmed_Aziz_Mhiri_CV_FR.pdf",
      docx_url: "/cv/Ahmed_Aziz_Mhiri_CV_FR.docx",
    },
  ]),
  social_links: published("social", [
    {
      slug: "email",
      label: "Email",
      url: "mailto:mhiriaziz13@gmail.com",
      link_group: "primary",
      icon_key: "email",
      show_in_contact: true,
      show_in_footer: true,
      include_in_same_as: false,
    },
    {
      slug: "linkedin",
      label: "LinkedIn",
      url: "https://linkedin.com/in/ahmed-aziz-mhiri",
      link_group: "primary",
      icon_key: "linkedin",
      show_in_contact: true,
      show_in_footer: true,
      include_in_same_as: true,
    },
    {
      slug: "github",
      label: "GitHub",
      url: "https://github.com/ahmedazizmhiri",
      link_group: "primary",
      icon_key: "github",
      show_in_contact: true,
      show_in_footer: true,
      include_in_same_as: true,
    },
    {
      slug: "malt",
      label: "Malt",
      url: "https://www.malt.fr/profile/ahmedazizmhiri",
      link_group: "freelance",
      show_in_contact: true,
      show_in_footer: true,
      include_in_same_as: true,
    },
    {
      slug: "upwork",
      label: "Upwork",
      url: "https://www.upwork.com/freelancers/~0102fbf36d3fefe947",
      link_group: "freelance",
      show_in_contact: true,
      show_in_footer: true,
      include_in_same_as: true,
    },
  ]),
  pages,
  page_sections: pageSections,
  page_section_items: pageSectionItems,
  volunteering: published("volunteering", [
    {
      role: "Outgoing Global Volunteer Member",
      organisation: "AIESEC Tunisia",
      date_label: "February to May 2022",
      domain: "Social services",
      summary:
        "Helped students find and prepare a volunteering project abroad.",
      description_items: [],
      focus_areas: [],
      archived: false,
    },
  ]),
};
