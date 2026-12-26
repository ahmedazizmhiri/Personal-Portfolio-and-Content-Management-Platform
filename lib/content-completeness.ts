export type ProjectSectionLike = {
  body?: unknown;
  bullets?: unknown;
  items?: unknown;
  media?: unknown;
  is_visible?: unknown;
  is_archived?: unknown;
  isVisible?: unknown;
};

export type ProjectLike = {
  slug?: unknown;
  title?: unknown;
  type?: unknown;
  tags?: unknown;
  tools?: unknown;
  summary?: unknown;
  description?: unknown;
  seo_title?: unknown;
  seo_description?: unknown;
  status?: unknown;
  published?: unknown;
  github_url?: unknown;
  linkedin_url?: unknown;
  demo_url?: unknown;
};

const hasText = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const hasNonEmptyList = (value: unknown) =>
  Array.isArray(value)
  && value.some(hasText);

const hasMeaningfulItems = (value: unknown) =>
  Array.isArray(value)
  && value.some((item) => {
    if (!item || typeof item !== "object") return false;
    const record = item as Record<string, unknown>;
    return hasText(record.value) || hasText(record.description);
  });

const hasMeaningfulMedia = (value: unknown) =>
  Array.isArray(value)
  && value.some((item) => {
    if (!item || typeof item !== "object") return false;
    const record = item as Record<string, unknown>;
    return hasText(record.mediaUrl)
      || hasText(record.media_url)
      || hasText(record.src)
      || hasText(record.url);
  });

const hasValidOptionalUrl = (value: unknown) => {
  if (!hasText(value)) return true;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

export const hasMeaningfulProjectSection = (section: ProjectSectionLike) =>
  hasText(section.body)
  || hasNonEmptyList(section.bullets)
  || hasMeaningfulItems(section.items)
  || hasMeaningfulMedia(section.media);

export const isVisibleProjectSection = (section: ProjectSectionLike) =>
  section.is_archived !== true
  && section.is_visible !== false
  && section.isVisible !== false;

export type ProjectCompleteness = {
  publishable: boolean;
  blockingIssues: string[];
  warnings: string[];
};

export const getProjectCompleteness = (
  project: ProjectLike,
  sections: ProjectSectionLike[] = [],
): ProjectCompleteness => {
  const blockingIssues: string[] = [];
  const warnings: string[] = [];
  const visibleSections = sections.filter(isVisibleProjectSection);
    const isPublishedProject =
    project.status === "published"
    && project.published === true;

  if (!hasText(project.title)) blockingIssues.push("Write a title.");
  if (!hasText(project.slug)) blockingIssues.push("Write the address of the page.");
  if (!hasText(project.summary)) blockingIssues.push("Write a summary.");
  if (!hasText(project.status)) blockingIssues.push("Choose a state.");
  if (
    (project.published === true && project.status !== "published")
    || (project.status === "published" && project.published !== true)
  ) {
    blockingIssues.push(
      "The state and the visibility of the project do not match.",
    );
  }
    if (isPublishedProject) {
    if (!hasText(project.type)) {
      blockingIssues.push(
        "Write the type of the project, under Overview.",
      );
    }

    if (!hasNonEmptyList(project.tags)) {
      blockingIssues.push(
        "Write at least one topic, under Overview.",
      );
    }
  } else {
    if (!hasText(project.type)) {
      warnings.push(
        "Write the type of the project, under Overview.",
      );
    }

    if (!hasNonEmptyList(project.tags)) {
      warnings.push(
        "Write at least one topic, under Overview.",
      );
    }
  }

  if (!hasNonEmptyList(project.tools)) {
    warnings.push(
      "Write the tools, under Overview.",
    );
  }
  if (visibleSections.some((section) => !hasMeaningfulProjectSection(section))) {
    blockingIssues.push(
      "One of the sections is empty. Give it a text, or hide it.",
    );
  }
  if (!visibleSections.some(hasMeaningfulProjectSection)) {
    blockingIssues.push(
      "Write at least one section, under Case Study.",
    );
  }
  if (
    !hasValidOptionalUrl(project.github_url)
    || !hasValidOptionalUrl(project.linkedin_url)
    || !hasValidOptionalUrl(project.demo_url)
  ) {
    blockingIssues.push("Correct the addresses under Links.");
  }

  if (!hasText(project.seo_title)) warnings.push("Write a title for search engines, under SEO & AI.");
  if (!hasText(project.seo_description)) {
    warnings.push("Write a description for search engines, under SEO & AI.");
  }

  return {
    publishable: blockingIssues.length === 0,
    blockingIssues,
    warnings,
  };
};
