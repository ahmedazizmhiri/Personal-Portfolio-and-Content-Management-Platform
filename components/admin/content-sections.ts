import type { SceneId } from "@/components/flight/route";
import { chapterLimits } from "@/data/story";
import {
  type CmsBlockType,
  cmsBlockOptions,
  cmsBlockRegistry,
} from "@/lib/cms-block-registry";
import type { CmsTableName } from "@/lib/cms-types";
import { sceneIds } from "@/lib/scenes";

import {
  type CmsField,
  docxMimeTypes,
  imageMimeTypes,
  pdfMimeTypes,
} from "./cms-field-input";

export type Row = Record<string, unknown>;
export type EditableTable = Exclude<
  CmsTableName,
  "site_settings" | "contact_messages" | "uploads"
>;

export type Section = {
  table: EditableTable;
  label: string;
  description: string;
  fields: CmsField[];
  /** There is one entry, and it cannot be added or deleted. */
  singleton?: boolean;
  /** Page of the site that shows it. */
  path?: string;
  /** One entry of the list, for buttons and questions. */
  entry?: string;
  /** Where a new entry belongs in the list. Without it, at the end. */
  newestFirst?: boolean;
};

export const imageAccept =
  ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";
const pdfAccept = ".pdf,application/pdf";
const docxAccept =
  ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** The name in the clouds is the start of the flight, not a stop. */
export const chapterScenes: SceneId[] = sceneIds.filter(
  (scene) => scene !== "takeoff",
);

export const image = (
  key: string,
  label: string,
  bucket: "public-assets" | "project-images" = "public-assets",
  more: Partial<Pick<CmsField, "required" | "helpText" | "unused">> = {},
): CmsField => ({
  key,
  label,
  kind: "asset-image",
  bucket,
  accept: imageAccept,
  allowedMimeTypes: imageMimeTypes,
  ...more,
});

const published: CmsField = {
  key: "published",
  label: "Show on the site",
  kind: "checkbox",
};
const visible: CmsField = {
  key: "is_visible",
  label: "Show on the site",
  kind: "checkbox",
};
const archived: CmsField = {
  key: "is_archived",
  label: "Archived",
  kind: "checkbox",
};
const order: CmsField = {
  key: "display_order",
  label: "Display order",
  kind: "number",
};
const months = {
  placeholder: "Jul 2026",
  helpText: "Month and year, as on LinkedIn.",
};

const searchGroup = "For search engines and AI assistants";

export const sections: Section[] = [
  {
    table: "story_chapters",
    label: "Home story",
    description: "The chapters of the flight on the home page.",
    path: "/",
    entry: "chapter",
    fields: [
      {
        key: "scene",
        label: "World",
        kind: "scene",
        scenes: chapterScenes,
        helpText:
          "What visitors fly to. The open sky fits a chapter without a place.",
      },
      {
        key: "place",
        label: "Name on the route",
        required: true,
        maxLength: chapterLimits.place,
        placeholder: "Rome",
      },
      {
        key: "title",
        label: "Title",
        required: true,
        maxLength: chapterLimits.title,
      },
      {
        key: "body",
        label: "Text",
        kind: "textarea",
        required: true,
        maxLength: chapterLimits.body,
        helpText: "Two or three short sentences read best beside a world.",
      },
      {
        key: "link_label",
        label: "Text of the link",
        maxLength: chapterLimits.link,
        helpText: "Leave the link empty when there is nothing more to see.",
      },
      {
        key: "link_url",
        label: "Page of the link",
        example: "/projects/el-mouradi-media-center or https://…",
      },
      published,
    ],
  },
  {
    table: "hero",
    label: "Home intro",
    singleton: true,
    description: "The first screen of the home page, and its last links.",
    path: "/",
    fields: [
      {
        key: "opening_line",
        label: "Sentence below your name",
        maxLength: chapterLimits.opening,
        group: "Start of the flight",
      },
      {
        key: "opening_button",
        label: "Button that starts the flight",
        maxLength: chapterLimits.button,
        group: "Start of the flight",
      },
      {
        key: "title",
        label: "Your name",
        helpText: "For screen readers. The name in the clouds is a 3D model.",
        group: "Start of the flight",
      },
      {
        key: "primary_cta_label",
        label: "First link: text",
        group: "End of the flight",
      },
      {
        key: "primary_cta_href",
        label: "First link: page",
        group: "End of the flight",
      },
      {
        key: "secondary_cta_label",
        label: "Second link: text",
        group: "End of the flight",
      },
      {
        key: "secondary_cta_href",
        label: "Second link: page",
        group: "End of the flight",
      },
      { key: "eyebrow", label: "Eyebrow", unused: true },
      { key: "subtitle", label: "Subtitle", unused: true },
      { key: "tagline", label: "Tagline", unused: true },
      {
        key: "dynamic_titles",
        label: "Dynamic titles",
        kind: "list",
        unused: true,
      },
    ],
  },
  {
    table: "profile",
    label: "Personal info",
    singleton: true,
    description: "Your name, job title, portrait and contact details.",
    path: "/about",
    fields: [
      { key: "full_name", label: "Full name", required: true },
      {
        key: "headline",
        label: "Job title",
        helpText: "Below your name on the home page.",
      },
      { key: "location", label: "Location" },
      {
        key: "email",
        label: "Email",
        kind: "email",
        helpText: "Messages of the contact form arrive here.",
      },
      {
        key: "availability",
        label: "Availability",
        helpText: "Below the contact form.",
      },
      image("avatar_url", "Portrait"),
      {
        key: "short_bio",
        label: "Short biography",
        kind: "textarea",
        group: searchGroup,
      },
      { key: "secondary_line", label: "Field of work", group: searchGroup },
      {
        key: "about_focus",
        label: "Topics you know",
        kind: "list",
        group: searchGroup,
      },
      {
        key: "linkedin_url",
        label: "LinkedIn address",
        kind: "external-url",
        helpText: "The links visitors see are under Contact links.",
        group: searchGroup,
      },
      {
        key: "github_url",
        label: "GitHub address",
        kind: "external-url",
        group: searchGroup,
      },
      { key: "tagline", label: "Tagline", unused: true },
      {
        key: "about_text",
        label: "About text",
        kind: "textarea",
        unused: true,
      },
    ],
  },
  {
    table: "projects",
    label: "Projects",
    description: "Every project has its own page and its own 3D world.",
    path: "/projects",
    entry: "project",
    fields: [
      {
        key: "title",
        label: "Title",
        required: true,
        helpText: "A short name. After a dash comes the detail.",
        example: "Chic-Chac — Digital Transformation",
      },
      {
        key: "slug",
        label: "Address",
        required: true,
        helpText:
          "The end of the page's address: small letters, numbers and hyphens.",
        example: "chic-chac-digital-transformation",
      },
      { key: "summary", label: "Summary", kind: "textarea", required: true },
      { key: "type", label: "Type", example: "Process automation" },
      { key: "role", label: "Your role", example: "Project lead" },
      { key: "tags", label: "Topics", kind: "list" },
      { key: "tools", label: "Tools", kind: "list" },
      {
        key: "scene",
        label: "World",
        kind: "scene",
        scenes: sceneIds,
        automatic: "sky",
        helpText: "The 3D world that stands for the project everywhere.",
      },
    ],
  },
  {
    table: "experience",
    label: "Work experience",
    description: "Your jobs, the newest first.",
    path: "/experience",
    entry: "job",
    newestFirst: true,
    fields: [
      { key: "company", label: "Company", required: true },
      {
        key: "role",
        label: "Role",
        required: true,
        example: "Head of IT Services | Process Automation",
        helpText: "What comes after the line | is shown smaller.",
      },
      { key: "location", label: "Location" },
      { key: "start_date", label: "Start", ...months },
      {
        key: "end_date",
        label: "End",
        placeholder: "Present",
        helpText: "Write Present for a job you still have.",
      },
      { key: "points", label: "What you did", kind: "list" },
      published,
      image("logo_url", "Company logo", "public-assets", { unused: true }),
      { key: "tools", label: "Tools", kind: "list", unused: true },
    ],
  },
  {
    table: "education",
    label: "Education",
    description: "Your studies, on the Education page and on the CV page.",
    path: "/education",
    entry: "degree",
    newestFirst: true,
    fields: [
      { key: "degree", label: "Degree", required: true },
      { key: "institution", label: "School", required: true },
      { key: "start_date", label: "Start", ...months },
      { key: "end_date", label: "End", ...months },
      {
        key: "status",
        label: "Result or status",
        helpText: "Shown on the CV page.",
        example: "Overall average 17.11/20",
      },
      {
        key: "description",
        label: "Text",
        kind: "textarea",
        helpText:
          "Shown on the Education page. Without it, the result is shown.",
      },
      published,
      { key: "location", label: "Location", unused: true },
    ],
  },
  {
    table: "skills",
    label: "Skills",
    description:
      "Skills in their groups. A group stands where its first skill stands.",
    path: "/expertise",
    entry: "skill",
    fields: [
      { key: "name", label: "Skill", required: true },
      {
        key: "category",
        label: "Group",
        required: true,
        helpText: "Choose a group, or type the name of a new one.",
      },
      published,
      {
        key: "description",
        label: "Description",
        kind: "textarea",
        unused: true,
      },
      {
        key: "icon_key",
        label: "Icon key",
        helpText: "React Icons export key: Si, Fa or Tb families.",
        example: "SiPython",
        unused: true,
      },
      {
        key: "icon_color",
        label: "Icon color",
        example: "#3776ab",
        unused: true,
      },
    ],
  },
  {
    table: "certifications",
    label: "Certifications",
    description: "Your certificates, with their picture when there is one.",
    path: "/certifications",
    entry: "certificate",
    newestFirst: true,
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "issuer", label: "Issued by" },
      { key: "date", label: "Date", placeholder: "October 2026" },
      image("image_url", "Picture of the certificate"),
      { key: "description", label: "Text", kind: "textarea" },
      {
        key: "credential_url",
        label: "Link to check it",
        kind: "external-url",
      },
      { key: "credential_id", label: "Credential ID", group: searchGroup },
      published,
      { key: "tags", label: "Skills and tags", kind: "list", unused: true },
    ],
  },
  {
    table: "volunteering",
    label: "Volunteering",
    description: "Volunteer roles, on the About page.",
    path: "/about#volunteering",
    entry: "role",
    newestFirst: true,
    fields: [
      { key: "role", label: "Role", required: true },
      { key: "organisation", label: "Organisation", required: true },
      { key: "start_date", label: "Start", ...months },
      { key: "end_date", label: "End", ...months },
      {
        key: "date_label",
        label: "Period in words",
        helpText: "Replaces the two dates when it is filled in.",
      },
      { key: "summary", label: "Text", kind: "textarea" },
      published,
      { key: "domain", label: "Domain", unused: true },
      image("logo_url", "Organisation logo", "public-assets", { unused: true }),
      { key: "logo_alt", label: "Logo description", unused: true },
      {
        key: "certification_id",
        label: "Related certification",
        kind: "select",
        unused: true,
      },
      {
        key: "description_items",
        label: "Details",
        kind: "list",
        unused: true,
      },
      { key: "focus_areas", label: "Focus areas", kind: "list", unused: true },
      { key: "archived", label: "Archived", kind: "checkbox", unused: true },
    ],
  },
  {
    table: "resumes",
    label: "CV files",
    description: "The CVs visitors can download, as PDF and Word.",
    path: "/resume",
    entry: "CV",
    fields: [
      { key: "label", label: "Name", required: true, example: "English CV" },
      {
        key: "variant",
        label: "Short code",
        required: true,
        helpText: "Small letters and hyphens. It stays the same.",
        example: "english-professional-cv",
      },
      {
        key: "pdf_url",
        label: "PDF file",
        kind: "asset-document",
        bucket: "resumes",
        accept: pdfAccept,
        allowedMimeTypes: pdfMimeTypes,
      },
      {
        key: "docx_url",
        label: "Word file",
        kind: "asset-document",
        bucket: "resumes",
        accept: docxAccept,
        allowedMimeTypes: docxMimeTypes,
      },
      published,
    ],
  },
  {
    table: "social_links",
    label: "Contact links",
    description:
      "Your profiles elsewhere, on the contact page and at the end of every page.",
    path: "/contact",
    entry: "link",
    fields: [
      { key: "label", label: "Name", required: true, placeholder: "Upwork" },
      {
        key: "url",
        label: "Address",
        required: true,
        placeholder: "https://example.com/profile",
        helpText: "For an email address, begin with mailto:",
      },
      {
        key: "slug",
        label: "Short code",
        required: true,
        helpText: "Small letters and hyphens. It stays the same.",
        example: "linkedin, github, malt",
      },
      {
        key: "link_group",
        label: "Group",
        kind: "select",
        required: true,
        options: [
          { label: "Main profiles", value: "primary" },
          { label: "Freelance", value: "freelance" },
        ],
      },
      { key: "show_in_contact", label: "On the contact page", kind: "checkbox" },
      { key: "show_in_footer", label: "At the end of pages", kind: "checkbox" },
      {
        key: "include_in_same_as",
        label: "Tell search engines that this profile is you",
        kind: "checkbox",
      },
      published,
      { key: "icon_key", label: "Icon key", unused: true },
      image("icon_url", "Custom icon", "public-assets", { unused: true }),
    ],
  },
  {
    table: "about",
    label: "About page fallback",
    singleton: true,
    description:
      "Used only when the About page has no text block. The page itself is under Pages.",
    fields: [
      { key: "body", label: "Text", kind: "textarea" },
      { key: "title", label: "Title", unused: true },
      { key: "highlights", label: "Highlights", kind: "list", unused: true },
      image("avatar_url", "Avatar", "public-assets", { unused: true }),
    ],
  },
  {
    table: "project_sections",
    label: "Project page content",
    description:
      "Text blocks displayed on each project page. Choose the project by name.",
    fields: [
      { key: "project_id", label: "Project", kind: "select", required: true },
      {
        key: "section_type",
        label: "Section type",
        kind: "select",
        options: [
          { label: cmsBlockRegistry.rich_text.label, value: "rich_text" },
          {
            label: cmsBlockRegistry.media_gallery.label,
            value: "media_gallery",
          },
        ],
        required: true,
      },
      { key: "title", label: "Title", required: true },
      { key: "body", label: "Body", kind: "textarea" },
      { key: "bullets", label: "Bullets", kind: "list" },
      { key: "sort_order", label: "Sort order", kind: "number" },
      visible,
      archived,
      {
        key: "layout_variant",
        label: "Layout",
        kind: "select",
        options: cmsBlockRegistry.rich_text.variants,
        unused: true,
      },
    ],
  },
  {
    table: "project_section_items",
    label: "Project section items",
    description:
      "Labels, figures and supporting details inside case-study sections.",
    fields: [
      {
        key: "project_section_id",
        label: "Project section",
        kind: "select",
        required: true,
      },
      { key: "label", label: "Label" },
      { key: "value", label: "Value" },
      { key: "description", label: "Description", kind: "textarea" },
      order,
      visible,
    ],
  },
  {
    table: "project_media",
    label: "Project media",
    description: "Screenshots and demonstrations attached to project pages.",
    fields: [
      { key: "project_id", label: "Project", kind: "select", required: true },
      image("media_url", "Media", "project-images", { required: true }),
      { key: "alt_text", label: "What the picture shows", required: true },
      { key: "caption", label: "Caption", kind: "textarea" },
      {
        key: "media_type",
        label: "Media type",
        kind: "select",
        options: ["image", "video", "document"],
      },
      order,
      visible,
    ],
  },
  {
    table: "pages",
    label: "Page settings",
    description:
      "Titles, navigation, and what search engines and shared links show.",
    entry: "page",
    fields: [
      {
        key: "title",
        label: "Page title",
        required: true,
        group: "Page settings",
      },
      {
        key: "slug",
        label: "Address",
        required: true,
        readOnly: true,
        helpText: "Fixed, so that links to the page never break.",
        group: "Page settings",
      },
      {
        key: "is_published",
        label: "Show on the site",
        kind: "checkbox",
        group: "Page settings",
      },
      {
        key: "scene",
        label: "World beside the title",
        kind: "scene",
        scenes: sceneIds,
        automatic: "sky",
        group: "Page settings",
      },
      {
        key: "navigation_label",
        label: "Name in the menu",
        helpText: "Keep it short.",
        group: "Navigation",
      },
      {
        key: "navigation_order",
        label: "Navigation order",
        kind: "number",
        group: "Navigation",
      },
      {
        key: "show_in_navigation",
        label: "Show in the menu",
        kind: "checkbox",
        group: "Navigation",
      },
      {
        key: "show_in_footer",
        label: "Show at the end of pages",
        kind: "checkbox",
        group: "Navigation",
      },
      {
        key: "seo_title",
        label: "SEO title",
        group: "SEO & social preview",
      },
      {
        key: "seo_description",
        label: "SEO description",
        kind: "textarea",
        group: "SEO & social preview",
      },
      {
        key: "open_graph_title",
        label: "Social preview title",
        group: "SEO & social preview",
      },
      {
        key: "open_graph_description",
        label: "Social preview description",
        kind: "textarea",
        group: "SEO & social preview",
      },
      {
        ...image("open_graph_image", "Social preview image", "public-assets", {
          helpText: "Leave it empty: the site then shows its own 3D picture.",
        }),
        group: "SEO & social preview",
      },
      {
        key: "page_key",
        label: "Stable page key",
        required: true,
        readOnly: true,
        advanced: true,
        helpText: "Internal identifier used by templates and migrations.",
        group: "Advanced identifiers",
      },
    ],
  },
  {
    table: "page_sections",
    label: "Page blocks",
    description: "The blocks of a page, with their texts.",
    entry: "block",
    fields: [
      { key: "page_id", label: "Page", kind: "select", required: true },
      {
        key: "section_type",
        label: "Block type",
        kind: "select",
        options: cmsBlockOptions,
        required: true,
      },
      { key: "title", label: "Title" },
      { key: "subtitle", label: "Subtitle" },
      { key: "description", label: "Text", kind: "textarea" },
      { key: "cta_label", label: "Button: text" },
      { key: "cta_href", label: "Button: page" },
      { key: "secondary_cta_label", label: "Second link: text" },
      { key: "secondary_cta_href", label: "Second link: page" },
      order,
      visible,
      archived,
      {
        key: "layout_variant",
        label: "Layout variant",
        kind: "select",
        options: cmsBlockRegistry.rich_text.variants,
        unused: true,
      },
      {
        key: "section_key",
        label: "Stable section key",
        readOnly: true,
        advanced: true,
        unused: true,
        helpText: "Generated by the builder and kept stable for revisions.",
      },
    ],
  },
  {
    table: "page_section_items",
    label: "Cards of page blocks",
    description: "Cards, facts, links and pictures inside the blocks of a page.",
    entry: "card",
    fields: [
      {
        key: "page_section_id",
        label: "Page block",
        kind: "select",
        required: true,
      },
      { key: "title", label: "Title" },
      { key: "subtitle", label: "Subtitle" },
      { key: "description", label: "Text", kind: "textarea" },
      { key: "link_label", label: "Link: text" },
      { key: "link_url", label: "Link: page" },
      image("media_url", "Picture"),
      { key: "media_alt", label: "What the picture shows" },
      order,
      visible,
    ],
  },
];

export const sectionOf = (table: string) =>
  sections.find((section) => section.table === table);

/** What each kind of block shows. Other fields would have no effect. */
const blockFields: Record<CmsBlockType, readonly string[]> = {
  hero: ["title", "subtitle", "description"],
  rich_text: ["title", "subtitle", "description"],
  split_content: ["title", "subtitle", "description"],
  custom_cards: ["title", "subtitle"],
  media_gallery: ["title", "subtitle"],
  stats: ["title"],
  featured_projects: ["title", "subtitle"],
  projects_grid: ["title", "subtitle"],
  experience_list: ["title", "subtitle"],
  education_list: ["title", "subtitle"],
  skills: ["title", "subtitle"],
  certifications_grid: ["title", "subtitle"],
  volunteering: ["title", "subtitle"],
  cta: [
    "title",
    "description",
    "cta_label",
    "cta_href",
    "secondary_cta_label",
    "secondary_cta_href",
  ],
};
const blockTexts = new Set(Object.values(blockFields).flat());

export const isUsedByBlock = (blockType: CmsBlockType, field: string) =>
  !blockTexts.has(field) || blockFields[blockType].includes(field);

/** The lists that belong in the menu. The others are behind the builders. */
export const everydayTables: EditableTable[] = [
  "experience",
  "education",
  "skills",
  "certifications",
  "volunteering",
  "resumes",
  "social_links",
];

export const advancedTables: EditableTable[] = [
  "projects",
  "project_sections",
  "project_section_items",
  "project_media",
  "pages",
  "page_sections",
  "page_section_items",
  "about",
];

const emptyValue = ({ kind, key }: CmsField) => {
  if (kind === "checkbox") return key === "published" || key === "is_visible";
  if (kind === "number") return 0;
  return kind === "list" ? [] : "";
};

/** A new entry. It is on the site as soon as it is saved. */
export const emptyRow = (section: Section): Row => {
  const row: Row = Object.fromEntries(
    section.fields.map((field) => [field.key, emptyValue(field)]),
  );
  switch (section.table) {
    case "story_chapters":
      return { ...row, scene: "sky" };
    // A project goes online later, from its own workspace.
    case "projects":
      return { ...row, status: "draft", published: false };
    case "social_links":
      return {
        ...row,
        link_group: "primary",
        show_in_contact: true,
        show_in_footer: true,
      };
    case "project_sections":
    case "page_sections":
      return { ...row, section_type: "rich_text", layout_variant: "default" };
    default:
      return row;
  }
};

/** Older entries may lack fields that the form needs. */
export const normalizeEditorRow = (section: Section, source: Row): Row => ({
  ...source,
  ...Object.fromEntries(
    section.fields
      .filter(({ key }) => source[key] === null || source[key] === undefined)
      .map((field) => [
        field.key,
        field.kind === "checkbox" ? false : emptyValue(field),
      ]),
  ),
});

/** "Chic-Chac — Digital Transformation" becomes "chic-chac-digital-transformation". */
export const addressOf = (title: string) =>
  title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
