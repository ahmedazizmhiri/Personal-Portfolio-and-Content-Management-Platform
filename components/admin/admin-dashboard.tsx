"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { FiExternalLink, FiMenu, FiPlus, FiSave } from "react-icons/fi";

import {
  cmsBlockRegistry,
  normalizeCmsBlockType,
  variantsForBlock,
} from "@/lib/cms-block-registry";
import {
  isOrderedCmsTable,
  type OrderedCmsTable,
  orderedLists,
} from "@/lib/cms-columns";
import type {
  AdminContentSnapshot,
  CmsTableName,
  ContactMessage,
  MessageAction,
} from "@/lib/cms-types";
import { sceneForPage, sceneForProject } from "@/lib/scenes";

import {
  adminApiError,
  adminFetch,
  type AdminRequest,
  isRecord,
  parseContactMessages,
  parseUploads,
  readJsonObject,
} from "./admin-api";
import { getProjectCompleteness } from "@/lib/content-completeness";
import { buttonClass, mainButtonClass } from "./admin-buttons";
import { type CmsField, CmsFieldInput } from "./cms-field-input";
import { ContactMessagesPanel } from "./contact-messages-panel";
import {
  type BuilderTable,
  PageBuilder,
  ProjectBuilder,
} from "./content-builder";
import { ContentList, isShown, SiteLink } from "./content-list";
import { DesignTextsOffer } from "./design-texts-offer";
import {
  addressOf,
  advancedTables,
  type EditableTable,
  emptyRow,
  everydayTables,
  isUsedByBlock,
  normalizeEditorRow,
  type Row,
  type Section,
  sectionOf,
  sections,
} from "./content-sections";
import { MediaLibrary } from "./media-library";
import { RevisionHistory } from "./revision-history";
import { SettingsPanel } from "./settings-panel";
import { inFlightOrder, StoryEditor } from "./story-editor";

type View =
  | "overview"
  | "page_builder"
  | "project_builder"
  | EditableTable
  | "contact_messages"
  | "uploads"
  | "settings";

const rowsFor = (snapshot: AdminContentSnapshot, table: CmsTableName): Row[] =>
  (Array.isArray(snapshot[table]) ? snapshot[table] : []).filter(isRecord);

const sortAndDedupeMessages = (messages: ContactMessage[]) => {
  const byId = new Map(messages.map((message) => [message.id, message]));
  return [...byId.values()].sort((left, right) => Date.parse(right.created_at) - Date.parse(left.created_at));
};

const actionSuccessMessage: Record<MessageAction, string> = {
  mark_read: "Message marked as read.",
  mark_unread: "Message marked as unread.",
  archive: "Message archived.",
  restore_read: "Message restored to the Inbox as read.",
  restore_unread: "Message restored to the Inbox as unread.",
  resend_notification: "Notification delivery retried.",
};

const pageTables: EditableTable[] = [
  "pages",
  "page_sections",
  "page_section_items",
];
const projectTables: EditableTable[] = [
  "projects",
  "project_sections",
  "project_section_items",
  "project_media",
];

const archivableTables = new Set<EditableTable>([
  "projects",
  "project_sections",
  "page_sections",
  "volunteering",
]);

const projectSectionsFor = (
  project: Row,
  records: Record<string, Row[]>,
) => {
  const projectId = String(project.id ?? "");
  return (records.project_sections ?? [])
    .filter((section) => String(section.project_id ?? "") === projectId)
    .map((section) => ({
      ...section,
      items: (records.project_section_items ?? []).filter(
        (item) =>
          String(item.project_section_id ?? "")
          === String(section.id ?? "")
          && item.is_visible !== false,
      ),
      media:
        section.section_type === "media"
        || section.section_type === "media_gallery"
          ? (records.project_media ?? []).filter(
            (item) =>
              String(item.project_id ?? "") === projectId
              && item.is_visible !== false,
          )
          : [],
    }));
};

const orderConfiguration: Partial<Record<
  EditableTable,
  { orderKey: string; parentKeys: string[] }
>> = {
  projects: { orderKey: "projects_page_order", parentKeys: [] },
  project_sections: { orderKey: "sort_order", parentKeys: ["project_id"] },
  project_section_items: {
    orderKey: "display_order",
    parentKeys: ["project_section_id"],
  },
  project_media: { orderKey: "display_order", parentKeys: ["project_id"] },
  page_sections: { orderKey: "display_order", parentKeys: ["page_id"] },
  page_section_items: {
    orderKey: "display_order",
    parentKeys: ["page_section_id"],
  },
};

const duplicateOrderIssue = (
  table: EditableTable,
  row: Row,
  rows: Row[],
) => {
  const configuration = orderConfiguration[table];
  if (!configuration) return null;
  const order = row[configuration.orderKey];
  if (typeof order !== "number" || !Number.isFinite(order)) return null;

  const duplicate = rows.some((candidate) =>
    candidate !== row
    && (
      typeof row.id !== "string"
      || typeof candidate.id !== "string"
      || candidate.id !== row.id
    )
    && candidate[configuration.orderKey] === order
    && configuration.parentKeys.every(
      (key) => candidate[key] === row[key],
    ));

  return duplicate
    ? `Duplicate ${configuration.orderKey.replaceAll("_", " ")}.`
    : null;
};

const linkedProjectIssue = (
  table: EditableTable,
  row: Row,
  projects: Row[],
) => {
  const isLinked = table === "page_section_items" || table === "story_chapters";
  if (!isLinked || typeof row.link_url !== "string") return null;
  const match = /^\/projects\/([^/?#]+)/.exec(row.link_url.trim());
  if (!match) return null;
  const linked = projects.find((project) => project.slug === match[1]);

  return linked?.published === true && linked.status === "published"
    ? null
    : "Linked project is missing or unpublished.";
};

/** Lists whose order can be changed where they are shown as a whole. */
const isSortable = (table: EditableTable): table is OrderedCmsTable =>
  isOrderedCmsTable(table) && !orderedLists[table].parent;

/** Rows in the order of the site, for lists that have one. */
const inSiteOrder = (table: EditableTable, rows: Row[]) => {
  if (!isSortable(table)) return rows;
  const { column } = orderedLists[table];
  return [...rows].sort(
    (left, right) => Number(left[column] ?? 0) - Number(right[column] ?? 0),
  );
};

const savedMessage = (row: Row) =>
  isShown(row)
    ? "Saved. The site shows it in a few seconds."
    : "Saved. It is not on the site yet.";

const recordIssues = (
  table: EditableTable,
  row: Row,
  records: Record<string, Row[]>,
) => [
  duplicateOrderIssue(table, row, records[table] ?? []),
  linkedProjectIssue(table, row, records.projects ?? []),
].filter((issue): issue is string => Boolean(issue));

const isCmsView = (value: string | null): value is View =>
  value !== null &&
  (
    value === "overview" ||
    value === "page_builder" ||
    value === "project_builder" ||
    value === "contact_messages" ||
    value === "uploads" ||
    value === "settings" ||
    sections.some((section) => section.table === value)
  );

const cmsViewFromLocation = (): View => {
  if (typeof window === "undefined") {
    return "overview";
  }

  const requestedView = new URLSearchParams(
    window.location.search,
  ).get("view");

  return isCmsView(requestedView)
    ? requestedView
    : "overview";
};

const cmsViewHref = (target: View) => {
  const url = new URL(window.location.href);

  if (target === "overview") {
    url.searchParams.delete("view");
  } else {
    url.searchParams.set("view", target);
  }

  return `${url.pathname}${url.search}${url.hash}`;
};

const MESSAGE_REFRESH_INTERVAL_MS = 5 * 60_000;

export const AdminDashboard = ({
  content,
  email,
  offersDesignTexts = false,
}: {
  content: AdminContentSnapshot;
  email?: string;
  /** Whether the pages can still take over the short texts of the design. */
  offersDesignTexts?: boolean;
}) => {
  const router = useRouter();
  const [view, setView] = useState<View>("overview");
  const [records, setRecords] = useState<Record<string, Row[]>>(() =>
    Object.fromEntries(sections.map((section) => [section.table, rowsFor(content, section.table)])),
  );
  const [messages, setMessages] = useState<ContactMessage[]>(() =>
    sortAndDedupeMessages(parseContactMessages(content.contact_messages)),
  );
    const [editing, setEditing] =
    useState<number | null>(
      null,
    );

  const [draft, setDraft] =
    useState<Row>({});

    const [
    selectedProjectContentId,
    setSelectedProjectContentId,
  ] = useState(() => {
    const projects =
      rowsFor(
        content,
        "projects",
      );

    const preferred =
      projects.find(
        (project) =>
          project.published ===
            true &&
          project.status ===
            "published",
      ) ??
      projects[0];

    return String(
      preferred?.id ?? "",
    );
  });

  const [
    selectedProjectSectionItemId,
    setSelectedProjectSectionItemId,
  ] = useState("");

  const [contentStatus, setContentStatus] =
    useState("");
  const [messageStatus, setMessageStatus] = useState("");
  const [pendingMessageId, setPendingMessageId] = useState<string | null>(null);
  const [logoutPending, setLogoutPending] = useState(false);
  const messageRefreshIdRef = useRef(0);
  const duplicateIdempotencyKeysRef = useRef(new Map<string, string>());
  const isReorderingRef = useRef(false);
  /** On small screens the menu makes room for what was chosen. */
  const [menuOpen, setMenuOpen] = useState(false);
  const initialUploads = useMemo(() => parseUploads(content.uploads), [content.uploads]);

  const request = useCallback<AdminRequest>(
    (url, init = {}) => adminFetch(url, init),
    [],
  );

  const active = sections.find((section) => section.table === view);
    const projectContentProjects =
    useMemo(
      () =>
        [
          ...(
            records.projects ??
            []
          ),
        ].sort(
          (
            left,
            right,
          ) => {
            const leftPublished =
              left.status ===
                "published"
                ? 0
                : 1;

            const rightPublished =
              right.status ===
                "published"
                ? 0
                : 1;

            if (
              leftPublished !==
              rightPublished
            ) {
              return (
                leftPublished -
                rightPublished
              );
            }

            return String(
              left.title ??
                left.slug ??
                "",
            ).localeCompare(
              String(
                right.title ??
                  right.slug ??
                  "",
              ),
            );
          },
        ),
      [
        records.projects,
      ],
    );

  const selectedProjectContent =
    useMemo(
      () =>
        projectContentProjects.find(
          (project) =>
            String(
              project.id ??
                "",
            ) ===
            selectedProjectContentId,
        ) ??
        null,
      [
        projectContentProjects,
        selectedProjectContentId,
      ],
    );

  const projectContentSections =
    useMemo(
      () =>
        (
          records.project_sections ??
          []
        )
          .filter(
            (section) =>
              String(
                section.project_id ??
                  "",
              ) ===
                selectedProjectContentId &&
              section.is_archived !==
                true,
          )
          .sort(
            (
              left,
              right,
            ) =>
              Number(
                left.sort_order ??
                  0,
              ) -
              Number(
                right.sort_order ??
                  0,
              ),
          ),
      [
        records.project_sections,
        selectedProjectContentId,
      ],
    );

  const activeSelectedProjectSectionItemId =
    projectContentSections.some(
      (section) =>
        String(
          section.id ?? "",
        ) ===
        selectedProjectSectionItemId,
    )
      ? selectedProjectSectionItemId
      : String(
          projectContentSections[0]
            ?.id ?? "",
        );

  const selectedProjectSectionItemSection =
    useMemo(
      () =>
        projectContentSections.find(
          (section) =>
            String(
              section.id ?? "",
            ) ===
            activeSelectedProjectSectionItemId,
        ) ?? null,
      [
        projectContentSections,
        activeSelectedProjectSectionItemId,
      ],
    );

  const projectSectionItems =
    useMemo(
      () =>
        (
          records.project_section_items ??
          []
        )
          .filter(
            (item) =>
              String(
                item.project_section_id ??
                  "",
              ) ===
              activeSelectedProjectSectionItemId,
          )
          .sort(
            (
              left,
              right,
            ) =>
              Number(
                left.display_order ??
                  0,
              ) -
              Number(
                right.display_order ??
                  0,
              ),
          ),
      [
        records.project_section_items,
        activeSelectedProjectSectionItemId,
      ],
    );

  const activeListRows =
    active?.table ===
    "project_sections"
      ? projectContentSections
      : active?.table ===
          "project_section_items"
        ? projectSectionItems
        : active
          ? inSiteOrder(active.table, records[active.table] ?? [])
          : [];

  const activeFields = useMemo(() => {
    if (!active) return [];

    return active.fields
      .filter(
        (field) =>
          !(
            (
              active.table ===
                "project_sections" &&
              field.key ===
                "project_id"
            ) ||
            (
              active.table ===
                "project_section_items" &&
              field.key ===
                "project_section_id"
            ) ||
            // These two pages always show the whole sky.
            (
              active.table === "pages" &&
              field.key === "scene" &&
              ["home", "projects"].includes(String(draft.page_key ?? ""))
            )
          ),
      )
      .map((field): CmsField => {
        if (field.kind !== "scene") return field;
        if (active.table === "projects") {
          const slug = String(draft.slug ?? "");
          return { ...field, automatic: sceneForProject({ slug }) };
        }
        if (active.table === "pages") {
          const pageKey = String(draft.page_key ?? "");
          return { ...field, automatic: sceneForPage({ pageKey }) };
        }
        const hasEarth = (records.story_chapters ?? []).some(
          (row) => row.scene === "world" && row.id !== draft.id,
        );
        return hasEarth
          ? {
              ...field,
              scenes: field.scenes.filter((scene) => scene !== "world"),
              helpText: `${field.helpText} The Earth is already your last stop.`,
            }
          : field;
      })
      .map((field): CmsField =>
        active.table === "page_sections" &&
        !isUsedByBlock(normalizeCmsBlockType(draft.section_type), field.key)
          ? { ...field, unused: true }
          : field,
      )
      .map((field) => field.key === "project_id"
      ? {
          ...field,
          options: (records.projects ?? []).map((project) => ({
            label: String(project.title ?? project.slug ?? "Untitled project"),
            value: String(project.id ?? ""),
          })).filter((option) => option.value),
        }
      : active.table === "skills" && field.key === "category"
        ? {
            ...field,
            suggestions: [
              ...new Set(
                inSiteOrder("skills", records.skills ?? []).map((skill) =>
                  String(skill.category ?? ""),
                ),
              ),
            ].filter(Boolean),
          }
      : field.key === "page_id"
        ? {
            ...field,
            options: (records.pages ?? []).map((page) => ({
              label: String(page.title ?? page.page_key ?? "Untitled page"),
              value: String(page.id ?? ""),
            })).filter((option) => option.value),
          }
      : field.key === "certification_id"
        ? {
            ...field,
            options: [
              { label: "No related certification", value: "" },
              ...(records.certifications ?? []).map((certification) => ({
                label: String(certification.name ?? "Untitled certification"),
                value: String(certification.id ?? ""),
              })).filter((option) => option.value),
            ],
          }
      : field.key === "project_section_id"
        ? {
            ...field,
            options: (records.project_sections ?? []).map((projectSection) => {
              const project = (records.projects ?? []).find(
                (candidate) =>
                  String(candidate.id ?? "")
                  === String(projectSection.project_id ?? ""),
              );
              return {
                label: `${String(project?.title ?? "Project")} — ${String(projectSection.title ?? "Untitled section")}`,
                value: String(projectSection.id ?? ""),
              };
            }).filter((option) => option.value),
          }
      : field.key === "page_section_id"
        ? {
            ...field,
            options: (records.page_sections ?? []).map((pageSection) => {
              const page = (records.pages ?? []).find(
                (candidate) =>
                  String(candidate.id ?? "")
                  === String(pageSection.page_id ?? ""),
              );
              return {
                label: `${String(page?.title ?? "Page")} — ${String(pageSection.title ?? cmsBlockRegistry[normalizeCmsBlockType(pageSection.section_type)].label)}`,
                value: String(pageSection.id ?? ""),
              };
            }).filter((option) => option.value),
          }
      : field.key === "layout_variant"
        && (
          active.table === "page_sections"
          || active.table === "project_sections"
        )
        ? {
            ...field,
            options: variantsForBlock(
              active.table === "project_sections"
                ? draft.section_type === "media_gallery"
                  ? "media_gallery"
                  : "rich_text"
                : normalizeCmsBlockType(draft.section_type),
            ),
          }
      : field);
  }, [
    active,
    draft.id,
    draft.page_key,
    draft.section_type,
    draft.slug,
    records.certifications,
    records.page_sections,
    records.pages,
    records.project_sections,
    records.projects,
    records.skills,
    records.story_chapters,
  ]);
  const activeFieldGroups = useMemo(() => {
    const grouped = new Map<string, CmsField[]>();
    activeFields.filter(({ unused }) => !unused).forEach((field) => {
      const group = field.group ?? "";
      grouped.set(group, [...(grouped.get(group) ?? []), field]);
    });
    return [...grouped.entries()];
  }, [activeFields]);
  const unusedFields = activeFields.filter(({ unused }) => unused);
  const activeBlockDefinition = useMemo(() => {
    if (
      active?.table !== "page_sections" &&
      active?.table !== "project_sections"
    ) return null;
    const blockType = active.table === "project_sections"
      ? draft.section_type === "media_gallery"
        ? "media_gallery"
        : "rich_text"
      : normalizeCmsBlockType(draft.section_type);
    return {
      blockType,
      definition: cmsBlockRegistry[blockType],
    };
  }, [active, draft.section_type]);
  const unread = messages.filter(({ status }) => status === "new").length;
  const online = (table: EditableTable) =>
    (records[table] ?? []).filter(isShown).length;
  const refreshMessages = useCallback(async () => {
    const refreshId = ++messageRefreshIdRef.current;
    try {
      const response = await request("/api/admin/messages?view=all");
      const data = await readJsonObject(response);
      if (refreshId !== messageRefreshIdRef.current) return;
      if (!response.ok || data.ok !== true) return;
      setMessages(sortAndDedupeMessages(parseContactMessages(data.messages)));
    } catch {
      // Keep the messages already on screen; the next visit tries again.
    }
  }, [request]);

  // The page already contains the messages. They are read again only when the
  // owner comes back to this tab after a while: every check costs database
  // reads, so an open tab must not keep asking.
  useEffect(() => {
    let lastRefresh = Date.now();
    const refreshIfStale = () => {
      if (
        document.visibilityState !== "visible" ||
        Date.now() - lastRefresh < MESSAGE_REFRESH_INTERVAL_MS
      ) {
        return;
      }
      lastRefresh = Date.now();
      void refreshMessages();
    };
    window.addEventListener("focus", refreshIfStale);
    document.addEventListener("visibilitychange", refreshIfStale);

    return () => {
      messageRefreshIdRef.current += 1;
      window.removeEventListener("focus", refreshIfStale);
      document.removeEventListener("visibilitychange", refreshIfStale);
    };
  }, [refreshMessages]);

  const logout = async () => {
    if (logoutPending) return;
    setLogoutPending(true);

    try {
      const response = await request("/api/auth/logout?next=/admin/login", {
        method: "POST",
      });

      if (!response.ok) {
        const data = await readJsonObject(response);
        setContentStatus(adminApiError(data));
        setLogoutPending(false);
        return;
      }

      window.location.assign(response.url || "/admin/login");
    } catch {
      setContentStatus("Logout could not be completed.");
      setLogoutPending(false);
    }
  };

  const beginEdit = (section: Section, index: number) => {
  const existingRow = records[section.table]?.[index];

  setEditing(index);
  setDraft(
    existingRow
      ? normalizeEditorRow(section, existingRow)
      : emptyRow(section),
  );
  setContentStatus("");
};

  /** The whole list an entry belongs to, when it is known here. */
  const siblingsOf = (table: EditableTable) => {
    if (table === "project_sections") return projectContentSections;
    if (table === "project_section_items") return projectSectionItems;
    return isSortable(table) ? (records[table] ?? []) : null;
  };

  const beginAdd = (
    section: Section,
  ) => {
    if (
      section.table ===
        "project_section_items" &&
      !activeSelectedProjectSectionItemId
    ) {
      setContentStatus(
        "Select a project section before adding an item.",
      );

      return;
    }

    setEditing(-1);

    const row =
      emptyRow(
        section,
      );

    if (
      section.table ===
        "volunteering"
    ) {
      row.stable_key =
        `volunteering-${Date.now()}`;
    }

    if (
      section.table ===
        "project_sections" &&
      selectedProjectContentId
    ) {
      row.project_id =
        selectedProjectContentId;
    }

    if (
      section.table ===
        "project_section_items" &&
      activeSelectedProjectSectionItemId
    ) {
      row.project_section_id =
        activeSelectedProjectSectionItemId;
    }

    const siblings = siblingsOf(section.table);
    if (siblings && isOrderedCmsTable(section.table)) {
      const { column } = orderedLists[section.table];
      const places = siblings.map((other) => Number(other[column] ?? 0));
      row[column] = section.newestFirst
        ? Math.min(10, ...places) - 10
        : Math.max(-10, ...places) + 10;
    }

    setDraft(
      row,
    );

    setContentStatus(
      "",
    );
  };

  const cancelEdit = () => {
    setEditing(null);
    setDraft({});
    setContentStatus("");
  };

  useEffect(() => {
    const syncViewFromHistory = () => {
      setView(cmsViewFromLocation());
      setEditing(null);
      setDraft({});
      setContentStatus("");
    };

    syncViewFromHistory();

    window.addEventListener(
      "popstate",
      syncViewFromHistory,
    );

    return () => {
      window.removeEventListener(
        "popstate",
        syncViewFromHistory,
      );
    };
  }, []);

  const selectView = (target: View) => {
    setMenuOpen(false);
    if (target === view) {
      cancelEdit();
      return;
    }

    window.history.pushState(
      {
        ...(window.history.state ?? {}),
        cmsView: target,
      },
      "",
      cmsViewHref(target),
    );

    setView(target);
    cancelEdit();
  };

  const persistRow = async (
    table: EditableTable,
    values: Row,
  ): Promise<Row | null> => {
    const response = await request("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        table,
        values,
        expectedUpdatedAt:
          typeof values.updated_at === "string"
            ? values.updated_at
            : undefined,
      }),
    });
    const data = await readJsonObject(response);
    const savedRow = isRecord(data.row) ? data.row : null;

    if (!response.ok || data.ok !== true || !savedRow) {
      if (process.env.NODE_ENV !== "production") {
        console.debug("CMS save failed", { status: response.status, data });
      }
      setContentStatus(adminApiError(data, sectionOf(table)?.fields));
      return null;
    }

    return savedRow;
  };

  const replaceRecord = (
    table: EditableTable,
    savedRow: Row,
    fallbackId?: string,
  ) => {
    setRecords((current) => {
      const next = [...(current[table] ?? [])];
      const savedId = String(savedRow.id ?? fallbackId ?? "");
      const index = next.findIndex(
        (candidate) => String(candidate.id ?? "") === savedId,
      );
      if (index >= 0) next[index] = savedRow;
      else next.push(savedRow);
      return { ...current, [table]: next };
    });
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!active) return;
    setContentStatus("Saving...");
    const savedRow = await persistRow(active.table, draft);
    if (!savedRow) return;

    replaceRecord(active.table, savedRow);
    if (active.table === "projects") {
      // The rest of a new project is written in its workspace.
      setContentStatus("Saved. Opening the workspace...");
      router.push(`/admin/projects/${String(savedRow.id)}`);
      return;
    }
    setContentStatus(savedMessage(savedRow));
    setEditing(null);
    setDraft({});
  };

  /** Saves an order, or copies the built-in story. Several rows change at once. */
  const changeList = async (
    table: OrderedCmsTable,
    change: { action: "reorder"; table: string; ids: string[] }
      | { action: "start_story" },
    done: string,
  ) => {
    // A second click would start from the order before the first one.
    if (isReorderingRef.current) return;
    isReorderingRef.current = true;
    setContentStatus("Saving...");
    try {
      const response = await request("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      });
      const data = await readJsonObject(response);
      if (!response.ok || data.ok !== true || !Array.isArray(data.rows)) {
        setContentStatus(adminApiError(data));
        return;
      }
      data.rows.filter(isRecord).forEach((row) => replaceRecord(table, row));
      setContentStatus(done);
    } catch {
      setContentStatus("The change could not be saved. Please try again.");
    } finally {
      isReorderingRef.current = false;
    }
  };

  const reorder = (table: OrderedCmsTable, ids: string[]) =>
    changeList(
      table,
      { action: "reorder", table, ids },
      "Order saved. The site shows it in a few seconds.",
    );

  /** Swaps an entry with its neighbour in the order of the site. */
  const moveRow = (
    table: OrderedCmsTable,
    rows: Row[],
    row: Row,
    step: -1 | 1,
  ) => {
    const ids = rows.map(({ id }) => String(id ?? ""));
    const from = rows.indexOf(row);
    const to = from + step;
    if (from < 0 || to < 0 || to >= rows.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    void reorder(table, ids);
  };

  const toggleRow = async (table: EditableTable, row: Row) => {
    const section = sectionOf(table);
    if (!section) return;
    const shown = isShown(row);
    setContentStatus("Saving...");
    const saved = await persistRow(table, {
      ...normalizeEditorRow(section, row),
      ...("is_visible" in row
        ? { is_visible: !shown }
        : { published: !shown, ...(shown ? {} : { archived: false }) }),
    });
    if (!saved) return;
    replaceRecord(table, saved);
    setContentStatus(
      shown ? "Hidden. Visitors cannot see it any more." : savedMessage(saved),
    );
  };

  const remove = async (section: Section, index: number) => {
    const row = records[section.table]?.[index];
    if (!row) return;
    if (!row.id) {
      setRecords((current) => ({
        ...current,
        [section.table]: current[section.table].filter((_, itemIndex) => itemIndex !== index),
      }));
      return;
    }
    const archives = archivableTables.has(section.table);
    if (!window.confirm(
      archives
        ? `Archive this ${section.entry ?? "entry"}?`
        : `Delete this ${section.entry ?? "entry"} for good? Hide it instead to keep it.`,
    )) return;

    const response = await request("/api/admin/content", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        table: section.table,
        id: row.id,
        expectedUpdatedAt: String(row.updated_at ?? ""),
      }),
    });
    const data = await readJsonObject(response);
    if (!response.ok || data.ok !== true) {
      setContentStatus(adminApiError(data));
      return;
    }

    const returnedRow = isRecord(data.row) ? data.row : null;
    setRecords((current) => {
      const next = [...current[section.table]];
      if (returnedRow) next[index] = returnedRow;
      else next.splice(index, 1);
      return { ...current, [section.table]: next };
    });
    setContentStatus(returnedRow ? "Archived." : "Deleted.");
  };

  const editRecord = (table: EditableTable, id: string) => {
    const section = sectionOf(table);
    const index = (records[table] ?? []).findIndex(
      (row) => String(row.id ?? "") === id,
    );
    if (!section || index < 0) {
      setContentStatus("This entry is no longer available. Reload the CMS.");
      return;
    }
    selectView(table);
    beginEdit(section, index);
  };

  const addRecord = (table: EditableTable, defaults: Row = {}) => {
    const section = sectionOf(table);
    if (!section) return;
    selectView(table);
    beginAdd(section);
    setDraft((current) => ({ ...current, ...defaults }));
  };

  const duplicateBuilderRecord = async (
    table: BuilderTable,
    id: string,
  ) => {
    if (table !== "page_sections" && table !== "project_sections") return;
    const source = (records[table] ?? []).find(
      (row) => String(row.id ?? "") === id,
    );
    if (!source) return;
    if (typeof source.updated_at !== "string") {
      setContentStatus("Reload the CMS before duplicating this block.");
      return;
    }
    const requestKey = `${table}:${id}:${source.updated_at}`;
    const idempotencyKey =
      duplicateIdempotencyKeysRef.current.get(requestKey)
      ?? window.crypto.randomUUID();
    duplicateIdempotencyKeysRef.current.set(requestKey, idempotencyKey);
    setContentStatus("Duplicating...");

    let response: Response;
    try {
      response = await request("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "duplicate",
          table,
          id,
          expectedUpdatedAt: source.updated_at,
          idempotencyKey,
        }),
      });
    } catch {
      setContentStatus(
        "The duplicate request was interrupted. Select Duplicate again to safely retry it.",
      );
      return;
    }
    const data = await readJsonObject(response);
    const savedParents = Array.isArray(data.rows)
      ? data.rows.filter(isRecord)
      : [];
    const savedChildren = Array.isArray(data.children)
      ? data.children.filter(isRecord)
      : [];
    const childTable =
      data.childTable === "page_section_items"
      || data.childTable === "project_section_items"
        ? data.childTable
        : null;
    if (
      !response.ok
      || data.ok !== true
      || savedParents.length === 0
      || !childTable
    ) {
      setContentStatus(adminApiError(data));
      return;
    }

    duplicateIdempotencyKeysRef.current.delete(requestKey);
    setRecords((current) => {
      const merge = (existing: Row[], incoming: Row[]) => {
        const byId = new Map(
          existing.map((row) => [String(row.id ?? ""), row]),
        );
        incoming.forEach((row) => byId.set(String(row.id ?? ""), row));
        return [...byId.values()];
      };
      return {
        ...current,
        [table]: merge(current[table] ?? [], savedParents),
        [childTable]: merge(current[childTable] ?? [], savedChildren),
      };
    });
    setContentStatus("Duplicated. Review the copy before publishing.");
  };

  const moveBuilderRecord = async (
    table: BuilderTable,
    id: string,
    direction: "up" | "down",
  ) => {
    if (table !== "page_sections" && table !== "project_sections") return;
    const orderKey =
      table === "page_sections" ? "display_order" : "sort_order";
    const parentKey = table === "page_sections" ? "page_id" : "project_id";
    const current = (records[table] ?? []).find(
      (row) => String(row.id ?? "") === id,
    );
    if (!current) return;
    const siblings = [...(records[table] ?? [])]
      .filter(
        (row) =>
          row.is_archived !== true &&
          row[parentKey] === current[parentKey],
      )
      .sort(
        (left, right) =>
          Number(left[orderKey] ?? 0) - Number(right[orderKey] ?? 0),
      );
    const index = siblings.findIndex(
      (row) => String(row.id ?? "") === id,
    );
    const neighbor = siblings[index + (direction === "up" ? -1 : 1)];
    if (!neighbor) return;
    if (
      typeof current.updated_at !== "string"
      || typeof neighbor.updated_at !== "string"
    ) {
      setContentStatus("Reload the CMS before reordering these blocks.");
      return;
    }
    setContentStatus("Reordering...");

    const response = await request("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "move",
        table,
        id,
        expectedUpdatedAt: current.updated_at,
        relatedId: String(neighbor.id ?? ""),
        relatedExpectedUpdatedAt: neighbor.updated_at,
        direction,
      }),
    });
    const data = await readJsonObject(response);
    const savedRows = Array.isArray(data.rows)
      ? data.rows.filter(isRecord)
      : [];
    if (!response.ok || data.ok !== true || savedRows.length === 0) {
      setContentStatus(adminApiError(data));
      return;
    }

    setRecords((currentRecords) => {
      const replacements = new Map(
        savedRows.map((row) => [String(row.id ?? ""), row]),
      );
      return {
        ...currentRecords,
        [table]: (currentRecords[table] ?? []).map(
          (row) => replacements.get(String(row.id ?? "")) ?? row,
        ),
      };
    });
    setContentStatus("Order updated.");
  };

  const toggleBuilderRecord = (table: BuilderTable, id: string) => {
    const row = (records[table] ?? []).find(
      (candidate) => String(candidate.id ?? "") === id,
    );
    if (row) void toggleRow(table, row);
  };

  const archiveBuilderRecord = (table: BuilderTable, id: string) => {
    const section = sectionOf(table);
    const index = (records[table] ?? []).findIndex(
      (row) => String(row.id ?? "") === id,
    );
    if (section && index >= 0) void remove(section, index);
  };

  const removeRow = (table: EditableTable, row: Row) => {
    const section = sectionOf(table);
    const index = (records[table] ?? []).indexOf(row);
    if (section && index >= 0) void remove(section, index);
  };

  const updateMessage = async (id: string, action: MessageAction) => {
    setPendingMessageId(id);
    setMessageStatus("Updating message...");
    try {
      const response = await request("/api/admin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const data = await readJsonObject(response);
      const updated = parseContactMessages([data.message])[0];
      if (!response.ok || data.ok !== true || !updated) {
        setMessageStatus(adminApiError(data));
        return;
      }

      setMessages((current) => sortAndDedupeMessages([
        updated,
        ...current.filter((message) => message.id !== updated.id),
      ]));
      setMessageStatus(actionSuccessMessage[action]);
    } catch {
      setMessageStatus("The message could not be updated.");
    } finally {
      setPendingMessageId(null);
    }
  };

  const deleteMessage = async (message: ContactMessage) => {
    const sender = message.name || message.email || "this sender";
    if (!window.confirm(`Permanently delete the message from ${sender}? This cannot be undone.`)) return;

    setPendingMessageId(message.id);
    setMessageStatus("Deleting message...");
    try {
      const response = await request("/api/admin/messages", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: message.id }),
      });
      const data = await readJsonObject(response);
      if (!response.ok || data.ok !== true || data.deletedId !== message.id) {
        setMessageStatus(adminApiError(data));
        return;
      }

      setMessages((current) => current.filter((item) => item.id !== message.id));
      setMessageStatus("Message permanently deleted.");
    } catch {
      setMessageStatus("The message could not be deleted.");
    } finally {
      setPendingMessageId(null);
    }
  };

  const status = (
    <p className="text-sm text-cyan-100" aria-live="polite">
      {contentStatus}
    </p>
  );

  const changeField = (key: string, value: unknown) =>
    setDraft((current) => {
      const next: Row = { ...current, [key]: value };
      if (key === "section_type") {
        const blockType =
          active?.table === "page_sections"
            ? normalizeCmsBlockType(value)
            : value === "media_gallery"
              ? "media_gallery"
              : "rich_text";
        next.layout_variant = variantsForBlock(blockType)[0];
      }
      // The address follows the title, until it is written by hand.
      if (
        active?.table === "projects" &&
        key === "title" &&
        current.slug === addressOf(String(current.title ?? ""))
      ) {
        next.slug = addressOf(String(value));
      }
      return next;
    });

  const fieldInput = (field: CmsField) => (
    <CmsFieldInput
      key={field.key}
      field={field}
      value={draft[field.key]}
      request={request}
      onChange={(value) => changeField(field.key, value)}
    />
  );

  /** What the owner most often comes for. */
  const tasks = [
    {
      title: "Tell a new chapter",
      text: "The flight of the home page: its worlds, texts and order.",
      start: () => selectView("story_chapters"),
    },
    {
      title: "Add a project",
      text: "A page of its own, with a 3D world, pictures and links.",
      start: () => addRecord("projects"),
    },
    {
      title: "Add a job",
      text: "Company, role, dates, and what you do there.",
      start: () => addRecord("experience"),
    },
    {
      title: "Add a certificate",
      text: "Its name, who issued it, and a picture or a link.",
      start: () => addRecord("certifications"),
    },
    {
      title: "Replace a CV",
      text: "The PDF and Word files that visitors download.",
      start: () => selectView("resumes"),
    },
    {
      title: "Change a page",
      text: "Its title, texts, place in the menu and search results.",
      start: () => selectView("page_builder"),
    },
  ];

  const navButton = (target: View, label: string, badge = 0) => (
    <button
      type="button"
      onClick={() => selectView(target)}
      className={`flex items-center justify-between gap-3 rounded-lg px-4 py-3 text-left text-sm transition ${
        view === target ? "bg-cyan-300/15 text-cyan-100" : "text-gray-300 hover:bg-white/10"
      }`}
    >
      <span>{label}</span>
      {badge > 0 && (
        <span className="min-w-6 rounded-full bg-cyan-300 px-1.5 py-0.5 text-center text-[0.65rem] font-bold text-[#100b24]" aria-label={`${badge} unread`}>
          {badge}
        </span>
      )}
    </button>
  );

  return (
    <section className="relative z-[20] mx-auto w-full max-w-7xl px-6 py-28 text-gray-200">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="Welcome-text text-sm uppercase">CMS Admin</p>
          <h1 className="mt-3 text-4xl font-bold text-white">Portfolio Dashboard</h1>
          <p className="mt-3 text-sm text-gray-400">Signed in as {email ?? "admin"}. Everything visitors read on the site can be changed here.</p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <Link href="/" target="_blank" className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 hover:bg-white/10">
            <FiExternalLink aria-hidden="true" />
            Open the site
          </Link>
          <Link href="/admin/security" className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 hover:bg-white/10">Security</Link>
          <button
            type="button"
            onClick={() => void logout()}
            disabled={logoutPending}
            className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 hover:bg-white/10 disabled:opacity-60"
          >
            {logoutPending ? "Logging out..." : "Logout"}
          </button>
        </div>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[16rem_1fr]">
        <button
          type="button"
          className={`${buttonClass} w-full lg:hidden`}
          aria-expanded={menuOpen}
          aria-controls="cms-menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <FiMenu aria-hidden="true" />
          Menu
        </button>
        <nav
          id="cms-menu"
          aria-label="CMS sections"
          className={`${menuOpen ? "flex" : "hidden"} h-fit flex-col gap-1 rounded-lg border border-white/10 bg-[#100b24]/80 p-3 lg:flex`}
        >
          {navButton("overview", "Overview")}
          <p className="mt-3 px-4 pb-1 text-xs font-semibold text-gray-400">
            On the site
          </p>
          {navButton("story_chapters", "Home story")}
          {navButton("hero", "Home intro")}
          {navButton("profile", "Personal info")}
          {navButton("project_builder", "Project Hub")}
          {everydayTables.map((table) => (
            <span key={table} className="contents">
              {navButton(table, sectionOf(table)?.label ?? table)}
            </span>
          ))}
          {navButton("page_builder", "Page Builder")}
          <p className="mt-3 px-4 pb-1 text-xs font-semibold text-gray-400">Tools</p>
          {navButton("contact_messages", "Contact Messages", unread)}
          {navButton("uploads", "Media Library")}
          {navButton("settings", "Settings")}
          <details className="mt-3 rounded-lg border border-white/5 bg-black/10">
            <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-medium text-gray-300">
              Advanced data tables
            </summary>
            <div className="flex flex-col gap-1 pb-2">
              {advancedTables.map((table) => (
                <span key={table} className="contents">
                  {navButton(table, sectionOf(table)?.label ?? table)}
                </span>
              ))}
            </div>
          </details>
        </nav>

        <div className="min-w-0 rounded-lg border border-white/10 bg-[#100b24]/90 p-5 shadow-xl shadow-[#2A0E61]/20">
          {view === "overview" && (
            <div>
              <h2 className="text-2xl font-bold text-white">Overview</h2>
              <p className="mt-2 text-sm leading-6 text-gray-400">
                What is new? Save it here, and the site shows it a few seconds
                later.
              </p>
              {offersDesignTexts ? <DesignTextsOffer /> : null}
              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {tasks.map(({ title, text, start }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={start}
                    className="rounded-lg border border-cyan-300/20 bg-cyan-300/10 p-4 text-left hover:bg-cyan-300/15"
                  >
                    <span className="font-semibold text-white">{title}</span>
                    <span className="mt-1 block text-sm leading-6 text-gray-300">
                      {text}
                    </span>
                  </button>
                ))}
              </div>
              <dl className="mt-8 grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                  ["Projects online", online("projects")],
                  ["Jobs online", online("experience")],
                  ["Certificates online", online("certifications")],
                  ["Unread messages", unread],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-white/10 bg-white/5 p-4">
                    <dt className="text-sm text-gray-400">{label}</dt>
                    <dd className="mt-2 text-2xl font-semibold text-white">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {view === "page_builder" && (
            <PageBuilder
              records={records}
              status={contentStatus}
              onEdit={editRecord}
              onAdd={addRecord}
              onDuplicate={(table, id) =>
                void duplicateBuilderRecord(table, id)
              }
              onMove={(table, id, direction) =>
                void moveBuilderRecord(table, id, direction)
              }
              onToggle={toggleBuilderRecord}
              onArchive={archiveBuilderRecord}
            />
          )}

          {view === "project_builder" && (
            <ProjectBuilder
              records={records}
              status={contentStatus}
              onAdd={addRecord}
              onReorder={(ids) => void reorder("projects", ids)}
            />
          )}

          {view === "story_chapters" && editing === null && (
            <>
              <StoryEditor
                rows={records.story_chapters ?? []}
                intro={records.hero?.[0]}
                role={String(records.profile?.[0]?.headline ?? "")}
                notesOf={(row) => recordIssues("story_chapters", row, records)}
                onStart={() =>
                  void changeList(
                    "story_chapters",
                    { action: "start_story" },
                    "The story is here now. The site looks the same until you change a chapter.",
                  )
                }
                onAdd={() => addRecord("story_chapters")}
                onEditIntro={() => {
                  const intro = records.hero?.[0];
                  if (intro) editRecord("hero", String(intro.id ?? ""));
                  else addRecord("hero");
                }}
                onMove={(row, step) =>
                  moveRow(
                    "story_chapters",
                    inFlightOrder(records.story_chapters ?? []),
                    row,
                    step,
                  )
                }
                onToggle={(row) => void toggleRow("story_chapters", row)}
                onEdit={(row) =>
                  editRecord("story_chapters", String(row.id ?? ""))
                }
                onRemove={(row) => removeRow("story_chapters", row)}
              />
              {status}
            </>
          )}

          {active && !(view === "story_chapters" && editing === null) && (
            <div>
                                          {(
                active.table ===
                  "project_sections" ||
                active.table ===
                  "project_section_items"
              ) && (
                <section className="mb-6 rounded-xl border border-cyan-300/15 bg-cyan-300/5 p-5">
                  <div
                    className={
                      active.table ===
                      "project_section_items"
                        ? "grid gap-4 lg:grid-cols-2"
                        : "grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"
                    }
                  >
                    <label className="grid gap-2 text-sm text-gray-300">
                      <span className="font-semibold text-white">
                        Project
                      </span>

                      <select
                        value={
                          selectedProjectContentId
                        }
                        onChange={(
                          event,
                        ) => {
                          setSelectedProjectContentId(
                            event
                              .target
                              .value,
                          );

                          setSelectedProjectSectionItemId(
                            "",
                          );

                          cancelEdit();
                        }}
                        className="min-h-11 w-full rounded-lg border border-white/10 bg-[#151030] px-3 py-2.5 text-white outline-none transition focus:border-cyan-300/60"
                      >
                        {projectContentProjects.map(
                          (
                            project,
                          ) => (
                            <option
                              key={String(
                                project.id,
                              )}
                              value={String(
                                project.id,
                              )}
                            >
                              {String(
                                project.title ??
                                  project.slug ??
                                  "Untitled project",
                              )}
                            </option>
                          ),
                        )}
                      </select>
                    </label>

                    {active.table ===
                    "project_section_items" ? (
                      <label className="grid gap-2 text-sm text-gray-300">
                        <span className="font-semibold text-white">
                          Section
                        </span>

                        <select
                          value={
                            activeSelectedProjectSectionItemId
                          }
                          onChange={(
                            event,
                          ) => {
                            setSelectedProjectSectionItemId(
                              event
                                .target
                                .value,
                            );

                            cancelEdit();
                          }}
                          disabled={
                            projectContentSections.length ===
                            0
                          }
                          className="min-h-11 w-full rounded-lg border border-white/10 bg-[#151030] px-3 py-2.5 text-white outline-none transition focus:border-cyan-300/60 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {projectContentSections.length ===
                          0 ? (
                            <option value="">
                              No active sections
                            </option>
                          ) : (
                            projectContentSections.map(
                              (
                                section,
                              ) => (
                                <option
                                  key={String(
                                    section.id,
                                  )}
                                  value={String(
                                    section.id,
                                  )}
                                >
                                  {String(
                                    section.title ??
                                      "Untitled section",
                                  )}
                                </option>
                              ),
                            )
                          )}
                        </select>
                      </label>
                    ) : (
                      <div className="text-sm text-gray-400">
                        <strong className="text-white">
                          {
                            projectContentSections.length
                          }
                        </strong>{" "}
                        active sections
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    {selectedProjectContent && (
                      <>
                        <span className="rounded-full bg-white/5 px-3 py-1 text-gray-300">
                          {String(
                            selectedProjectContent.status ??
                              "unknown",
                          )}
                        </span>

                        <span className="rounded-full bg-white/5 px-3 py-1 font-mono text-gray-400">
                          /projects/
                          {String(
                            selectedProjectContent.slug ??
                              "",
                          )}
                        </span>
                      </>
                    )}

                    {active.table ===
                      "project_section_items" && (
                      <>
                        <span className="rounded-full bg-white/5 px-3 py-1 text-gray-300">
                          {
                            projectContentSections.length
                          }{" "}
                          active sections
                        </span>

                        <span className="rounded-full bg-white/5 px-3 py-1 text-gray-300">
                          {
                            projectSectionItems.length
                          }{" "}
                          items in selected
                          section
                        </span>

                        {selectedProjectSectionItemSection && (
                          <span className="rounded-full bg-cyan-300/10 px-3 py-1 text-cyan-100">
                            Section:{" "}
                            {String(
                              selectedProjectSectionItemSection.title ??
                                "Untitled section",
                            )}
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {active.table ===
                    "project_section_items" &&
                    projectContentSections.length ===
                      0 && (
                      <p className="mt-4 text-sm text-amber-200">
                        This project
                        currently has no
                        active sections.
                        Add a section in
                        Project page
                        content first.
                      </p>
                    )}
                </section>
              )}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-white">{active.label}</h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-400">{active.description}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {pageTables.includes(active.table) && (
                    <button
                      type="button"
                      onClick={() => selectView("page_builder")}
                      className={buttonClass}
                    >
                      Back to Page Builder
                    </button>
                  )}
                  {projectTables.includes(active.table) && (
                    <button
                      type="button"
                      onClick={() => selectView("project_builder")}
                      className={buttonClass}
                    >
                      Back to Project Hub
                    </button>
                  )}
                  {active.path && <SiteLink path={active.path} />}
                  {editing === null &&
                    !(active.singleton && records[active.table]?.length) && (
                      <button
                        type="button"
                        onClick={() => beginAdd(active)}
                        disabled={
                          active.table === "project_section_items" &&
                          !activeSelectedProjectSectionItemId
                        }
                        className={mainButtonClass}
                      >
                        <FiPlus aria-hidden="true" />
                        Add{active.entry ? ` a ${active.entry}` : ""}
                      </button>
                    )}
                </div>
              </div>

              {editing !== null ? (
                <form onSubmit={save} className="mt-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    {activeFieldGroups.map(([group, fields]) => (
                      <fieldset
                        key={group || "content"}
                        className={
                          group
                            ? "grid gap-4 rounded-lg border border-white/10 p-4 md:col-span-2 md:grid-cols-2"
                            : "contents"
                        }
                      >
                        {group && (
                          <legend className="px-2 text-sm font-semibold text-cyan-100">
                            {group}
                          </legend>
                        )}
                        {fields.map(fieldInput)}
                      </fieldset>
                    ))}
                    {unusedFields.length > 0 && (
                      <details className="rounded-lg border border-white/10 p-4 md:col-span-2">
                        <summary className="cursor-pointer text-sm font-medium text-gray-300">
                          Not shown in the present design
                        </summary>
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                          {unusedFields.map(fieldInput)}
                        </div>
                      </details>
                    )}
                  </div>
                  {activeBlockDefinition && (
                    <aside className="mt-5 rounded-lg border border-cyan-300/15 bg-cyan-300/5 p-4">
                      <p className="text-sm font-semibold text-cyan-100">
                        {activeBlockDefinition.definition.label}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-gray-300">
                        {activeBlockDefinition.definition.description}
                      </p>
                      <p className="mt-2 text-xs leading-5 text-gray-400">
                        Example: {activeBlockDefinition.definition.example}
                      </p>
                    </aside>
                  )}
                  {active.table === "projects" && (
                    <p className="mt-5 max-w-2xl rounded-lg border border-cyan-300/15 bg-cyan-300/5 p-4 text-sm leading-6 text-gray-200">
                      This saves a draft that nobody can see yet, and opens its
                      workspace. Add its texts and pictures there, then put it
                      online under Publishing.
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button type="submit" className={mainButtonClass}>
                      <FiSave aria-hidden="true" />
                      Save
                    </button>
                    <button type="button" onClick={cancelEdit} className={buttonClass}>
                      Cancel
                    </button>
                    {status}
                  </div>
                  {editing >= 0 && typeof draft.id === "string" && (
                    <RevisionHistory
                      table={active.table}
                      recordId={draft.id}
                      request={request}
                      onUse={(values) => {
                        setDraft((current) => ({
                          ...current,
                          ...values,
                          id: current.id,
                          updated_at: current.updated_at,
                        }));
                        setContentStatus(
                          "The earlier version is in the form. Save it to use it.",
                        );
                      }}
                    />
                  )}
                </form>
              ) : (
                <div className="mt-6 grid gap-3">
                  {status}
                  <ContentList
                    rows={activeListRows}
                    empty={
                      active.table === "project_section_items" &&
                      !activeSelectedProjectSectionItemId
                        ? "Select a project with at least one active section."
                        : "There is nothing here yet."
                    }
                    removes={
                      archivableTables.has(active.table) ? "Archive" : "Delete"
                    }
                    notesOf={(row) => recordIssues(active.table, row, records)}
                    workspaceOf={
                      active.table === "projects"
                        ? (row) => `/admin/projects/${String(row.id ?? "")}`
                        : undefined
                    }
                    onMove={
                      isOrderedCmsTable(active.table) &&
                      siblingsOf(active.table)
                        ? (row, step) =>
                            moveRow(
                              active.table as OrderedCmsTable,
                              activeListRows,
                              row,
                              step,
                            )
                        : undefined
                    }
                    onToggle={
                      // The site needs these. Pages are hidden in their settings.
                      active.singleton || active.table === "pages"
                        ? undefined
                        : (row) => void toggleRow(active.table, row)
                    }
                    onEdit={(row) =>
                      editRecord(active.table, String(row.id ?? ""))
                    }
                    onRemove={
                      active.singleton || active.table === "pages"
                        ? undefined
                        : (row) => removeRow(active.table, row)
                    }
                  />
                </div>
              )}
            </div>
          )}

          {view === "contact_messages" && (
            <ContactMessagesPanel
              messages={messages}
              pendingMessageId={pendingMessageId}
              status={messageStatus}
              onAction={updateMessage}
              onDelete={deleteMessage}
            />
          )}

          {view === "uploads" && <MediaLibrary initialUploads={initialUploads} request={request} />}

          {view === "settings" && (
            <SettingsPanel
              initialEmail={email}
              messages={messages}
              pendingMessageId={pendingMessageId}
              messageStatus={messageStatus}
              request={request}
              onMessageAction={updateMessage}
              onMessageDelete={deleteMessage}
            />
          )}
        </div>
      </div>
    </section>
  );
};
