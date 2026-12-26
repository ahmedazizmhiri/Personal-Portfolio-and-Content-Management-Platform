/** Looks that several parts of the back office share. */
export const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-gray-100 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40";

export const iconButtonClass = `${buttonClass} min-w-11 !px-2.5`;

export const dangerClass = `${buttonClass} border-red-300/20 bg-red-500/10 text-red-100 hover:bg-red-500/20`;

export const mainButtonClass =
  "button-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40";

export const noteClass =
  "rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-100";

/** A list entry that begins with its 3D world. */
export const worldRowClass =
  "grid grid-cols-[4rem_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-lg border border-white/10 bg-white/5 p-4 xl:grid-cols-[5rem_minmax(0,1fr)_auto] xl:items-center";
