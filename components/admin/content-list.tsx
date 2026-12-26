import Link from "next/link";
import {
  FiArrowDown,
  FiArrowUp,
  FiEdit2,
  FiExternalLink,
  FiEye,
  FiEyeOff,
  FiTrash2,
} from "react-icons/fi";

import {
  buttonClass,
  dangerClass,
  iconButtonClass,
  noteClass,
} from "./admin-buttons";
import type { Row } from "./content-sections";

const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

export const titleOf = (row: Row, index = 0) =>
  text(row.full_name) ||
  text(row.title) ||
  text(row.name) ||
  text(row.degree) ||
  text(row.role) ||
  text(row.label) ||
  `Entry ${index + 1}`;

/** What tells an entry apart from its neighbours. */
const detailOf = (row: Row) => {
  const period = [text(row.start_date), text(row.end_date)]
    .filter(Boolean)
    .join(" to ");
  return [
    text(row.company) || text(row.institution) || text(row.organisation),
    text(row.date_label) || period || text(row.date),
    text(row.category) || text(row.issuer) || text(row.headline),
    text(row.summary) ||
      text(row.body) ||
      text(row.value) ||
      text(row.description) ||
      text(row.url) ||
      text(row.pdf_url).split("/").pop(),
  ]
    .filter(Boolean)
    .join(", ");
};

export const isShown = (row: Row) =>
  row.published !== false &&
  row.is_published !== false &&
  row.is_visible !== false &&
  row.is_archived !== true &&
  row.archived !== true;

/** Changes the place of an entry in its list. */
export function MoveButtons({
  title,
  first = false,
  last = false,
  onMove,
}: {
  title: string;
  first?: boolean;
  last?: boolean;
  onMove: (step: -1 | 1) => void;
}) {
  return (
    <>
      <button
        type="button"
        className={iconButtonClass}
        aria-label={`Move ${title} up`}
        disabled={first}
        onClick={() => onMove(-1)}
      >
        <FiArrowUp aria-hidden="true" />
      </button>
      <button
        type="button"
        className={iconButtonClass}
        aria-label={`Move ${title} down`}
        disabled={last}
        onClick={() => onMove(1)}
      >
        <FiArrowDown aria-hidden="true" />
      </button>
    </>
  );
}

/** Up, down, hide, edit and delete, for one entry of a list. */
export function EntryActions({
  title,
  shown,
  first,
  last,
  removes = "Delete",
  onMove,
  onToggle,
  onEdit,
  onRemove,
}: {
  title: string;
  shown: boolean;
  first?: boolean;
  last?: boolean;
  removes?: "Delete" | "Archive";
  onMove?: (step: -1 | 1) => void;
  onToggle?: () => void;
  onEdit: () => void;
  onRemove?: () => void;
}) {
  return (
    <div className="flex shrink-0 flex-wrap gap-2">
      {onMove ? (
        <MoveButtons title={title} first={first} last={last} onMove={onMove} />
      ) : null}
      {onToggle ? (
        <button
          type="button"
          className={buttonClass}
          aria-label={`${shown ? "Hide" : "Show"} ${title}`}
          onClick={onToggle}
        >
          {shown ? (
            <FiEyeOff aria-hidden="true" />
          ) : (
            <FiEye aria-hidden="true" />
          )}
          {shown ? "Hide" : "Show"}
        </button>
      ) : null}
      <button
        type="button"
        className={buttonClass}
        aria-label={`Edit ${title}`}
        onClick={onEdit}
      >
        <FiEdit2 aria-hidden="true" />
        Edit
      </button>
      {onRemove ? (
        <button
          type="button"
          className={`${dangerClass} min-w-11 !px-2.5`}
          aria-label={`${removes} ${title}`}
          onClick={onRemove}
        >
          <FiTrash2 aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

/** Leads to the page of the site that shows the entries. */
export function SiteLink({ path }: { path: string }) {
  return (
    <Link href={path} target="_blank" className={buttonClass}>
      <FiExternalLink aria-hidden="true" />
      See it on the site
    </Link>
  );
}

/** The entries of a list, in the order of the site. */
export function ContentList({
  rows,
  empty,
  removes,
  notesOf,
  workspaceOf,
  onMove,
  onToggle,
  onEdit,
  onRemove,
}: {
  rows: Row[];
  empty: string;
  removes: "Delete" | "Archive";
  notesOf: (row: Row) => string[];
  /** Entries with an editor of their own. */
  workspaceOf?: (row: Row) => string;
  onMove?: (row: Row, step: -1 | 1) => void;
  onToggle?: (row: Row) => void;
  onEdit: (row: Row) => void;
  onRemove?: (row: Row) => void;
}) {
  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-gray-400">{empty}</p>;
  }

  return (
    <ul className="grid gap-3">
      {rows.map((row, index) => {
        const title = titleOf(row, index);
        const detail = detailOf(row);
        const shown = isShown(row);
        return (
          <li
            key={String(row.id ?? index)}
            className="flex flex-col gap-4 rounded-lg border border-white/10 bg-white/5 p-4 xl:flex-row xl:items-start xl:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-white">{title}</h3>
                {shown ? null : (
                  <span className={noteClass}>Not on the site</span>
                )}
                {notesOf(row).map((note) => (
                  <span key={note} className={noteClass}>
                    {note}
                  </span>
                ))}
              </div>
              {detail && detail !== title ? (
                <p className="mt-1 line-clamp-2 text-sm text-gray-400">
                  {detail}
                </p>
              ) : null}
            </div>
            {workspaceOf ? (
              <Link href={workspaceOf(row)} className={buttonClass}>
                Workspace
              </Link>
            ) : (
              <EntryActions
                title={title}
                shown={shown}
                first={index === 0}
                last={index === rows.length - 1}
                removes={removes}
                onMove={onMove ? (step) => onMove(row, step) : undefined}
                onToggle={onToggle ? () => onToggle(row) : undefined}
                onEdit={() => onEdit(row)}
                onRemove={onRemove ? () => onRemove(row) : undefined}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
