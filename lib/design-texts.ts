import { contentSnapshot } from "@/data/content-snapshot";
import type { Row } from "@/lib/firebase/database";
import { builtInRows } from "@/lib/story";

/**
 * The design came with short texts. This turns them into changes to what the
 * CMS holds, so that the owner can take them over with one click.
 *
 * Dates, links, pictures and files stay. What the design leaves out is hidden
 * or archived, never deleted. Once the CMS has the texts, this can be removed.
 */
export type TextChange = {
  table: string;
  /** Without one, the entry is new. */
  id?: string;
  values: Row;
};

type Content = Record<string, Row[]>;

/** Remembers in the site settings that the owner has decided. */
export const DESIGN_TEXTS_KEY = "design_texts";

const pick = (row: Row, fields: readonly string[]): Row =>
  Object.fromEntries(fields.map((field) => [field, row[field] ?? ""]));

const isEmpty = (value: unknown) =>
  value === null ||
  value === undefined ||
  value === "" ||
  (Array.isArray(value) && value.length === 0);

const isSame = (left: unknown, right: unknown) =>
  (isEmpty(left) && isEmpty(right)) ||
  JSON.stringify(left) === JSON.stringify(right);

const changed = (
  table: string,
  row: Row | undefined,
  values: Row,
): TextChange[] => {
  if (!row) return [{ table, values }];
  return Object.entries(values).every(([key, value]) => isSame(row[key], value))
    ? []
    : [{ table, id: row.id, values }];
};

const inOrder = (rows: Row[], column: string) =>
  [...rows].sort((left, right) => (left[column] ?? 0) - (right[column] ?? 0));

const plain = (value: unknown) => String(value ?? "").trim().toLowerCase();

/** Entries that both sides have: how they are recognised, and their texts. */
const lists: Record<string, { key: (row: Row) => string; fields: string[] }> = {
  profile: {
    key: () => "",
    fields: [
      "headline",
      "secondary_line",
      "availability",
      "short_bio",
      "about_focus",
    ],
  },
  hero: {
    key: () => "",
    fields: ["primary_cta_label", "secondary_cta_label"],
  },
  projects: {
    key: ({ slug }) => slug,
    fields: [
      "title",
      "type",
      "role",
      "summary",
      "tags",
      "tools",
      "seo_title",
      "seo_description",
      "open_graph_image",
    ],
  },
  experience: {
    key: ({ start_date, end_date }) => `${start_date} ${end_date}`,
    fields: ["company", "location", "points"],
  },
  education: {
    key: ({ start_date }) => start_date,
    fields: ["institution", "degree", "status", "description"],
  },
  certifications: {
    key: ({ name }) => plain(name).split(/\W+/).slice(0, 2).join(" "),
    fields: ["name", "issuer", "date", "description"],
  },
  volunteering: {
    key: ({ organisation }) => plain(organisation),
    fields: ["role", "date_label", "summary"],
  },
  resumes: { key: ({ variant }) => variant, fields: ["label"] },
  pages: {
    key: ({ page_key }) => page_key,
    fields: [
      "title",
      "seo_title",
      "seo_description",
      "open_graph_title",
      "open_graph_description",
      "open_graph_image",
      "navigation_label",
      "navigation_order",
      "show_in_navigation",
      "show_in_footer",
    ],
  },
};

const listChanges = (content: Content) =>
  Object.entries(lists).flatMap(([table, { key, fields }]) =>
    (contentSnapshot[table] ?? []).flatMap((wanted) => {
      const row = (content[table] ?? []).find(
        (candidate) => key(candidate) === key(wanted),
      );
      return row ? changed(table, row, pick(wanted, fields)) : [];
    }),
  );

const skillChanges = (content: Content) => {
  const present = content.skills ?? [];
  const wanted = contentSnapshot.skills;
  const named = (rows: Row[], { name }: Row) =>
    rows.find((row) => plain(row.name) === plain(name));
  return [
    ...wanted.flatMap((skill) =>
      changed("skills", named(present, skill), {
        ...pick(skill, ["name", "category", "sort_order"]),
        published: true,
      }),
    ),
    ...present
      .filter((row) => row.published !== false && !named(wanted, row))
      .flatMap((row) => changed("skills", row, { published: false })),
  ];
};

/** The sections of a project take the texts in turn. The rest is archived. */
const sectionChanges = (content: Content) =>
  contentSnapshot.projects.flatMap((wantedProject) => {
    const project = (content.projects ?? []).find(
      ({ slug }) => slug === wantedProject.slug,
    );
    if (!project) return [];
    const wanted = contentSnapshot.project_sections.filter(
      ({ project_id }) => project_id === wantedProject.id,
    );
    const present = inOrder(
      (content.project_sections ?? []).filter(
        (section) =>
          section.project_id === project.id &&
          section.is_visible !== false &&
          section.is_archived !== true,
      ),
      "sort_order",
    );
    return [
      ...wanted.flatMap((section, index) =>
        changed("project_sections", present[index], {
          ...pick(section, [
            "title",
            "body",
            "bullets",
            "section_type",
            "layout_variant",
            "sort_order",
          ]),
          project_id: project.id,
        }),
      ),
      ...present
        .slice(wanted.length)
        .flatMap((section) =>
          changed("project_sections", section, {
            is_visible: false,
            is_archived: true,
          }),
        ),
    ];
  });

/** A block keeps its kind. Kinds that the design does not have are hidden. */
const blockChanges = (content: Content) =>
  contentSnapshot.pages.flatMap((wantedPage) => {
    const page = (content.pages ?? []).find(
      ({ page_key }) => page_key === wantedPage.page_key,
    );
    if (!page) return [];
    const wanted = contentSnapshot.page_sections.filter(
      ({ page_id }) => page_id === wantedPage.id,
    );
    const present = (content.page_sections ?? []).filter(
      (block) => block.page_id === page.id && block.is_archived !== true,
    );
    const ofKind = (blocks: Row[], { section_type }: Row) =>
      blocks.find((block) => block.section_type === section_type);
    return [
      ...wanted
        // The home page starts with the flight instead.
        .filter(({ section_type }) => section_type !== "hero")
        .flatMap((block) =>
          changed("page_sections", ofKind(present, block), {
            ...pick(block, [
              "section_type",
              "title",
              "subtitle",
              "description",
              "cta_label",
              "cta_href",
              "layout_variant",
              "display_order",
            ]),
            is_visible: true,
            ...(ofKind(present, block)
              ? {}
              : {
                  page_id: page.id,
                  section_key: block.section_type.replaceAll("_", "-"),
                }),
          }),
        ),
      ...present
        .filter((block) => !ofKind(wanted, block))
        .flatMap((block) =>
          changed("page_sections", block, { is_visible: false }),
        ),
    ];
  });

const chapterChanges = (content: Content): TextChange[] =>
  (content.story_chapters ?? []).length > 0
    ? []
    : builtInRows().map((values) => ({ table: "story_chapters", values }));

export const designTextChanges = (content: Content): TextChange[] => [
  ...listChanges(content),
  ...skillChanges(content),
  ...sectionChanges(content),
  ...blockChanges(content),
  ...chapterChanges(content),
];

/** Whether the owner still has to decide about the texts of the design. */
export const offersDesignTexts = (content: Content) =>
  !(content.site_settings ?? []).some(({ key }) => key === DESIGN_TEXTS_KEY) &&
  designTextChanges(content).length > 0;
