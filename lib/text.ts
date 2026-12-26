/** Small helpers that keep the public pages short, whatever the CMS contains. */

/** "Just Sunshine — UK Travel Agency Relaunch" becomes a name and a detail. */
export const splitTitle = (title: string, owner = "") => {
  const [first, ...rest] = title.split(/\s+[—–]\s+/);
  const detail = rest.join(", ").trim();
  if (!detail) return { name: title.trim(), detail: "" };
  return first.trim() === owner.trim()
    ? { name: detail, detail: "" }
    : { name: first.trim(), detail };
};

/** The first sentence, or a clean cut when that sentence is long. */
export const brief = (text: string, limit = 150) => {
  const clean = text.replace(/\s+/g, " ").trim();
  const sentence = /^.*?[.!?](?=\s|$)/.exec(clean)?.[0] ?? clean;
  if (sentence.length <= limit) return sentence;
  const cut = sentence.slice(0, limit);
  const end = Math.max(cut.lastIndexOf(", "), cut.lastIndexOf(": "));
  const short = end > limit * 0.55 ? cut.slice(0, end) : cut.slice(0, cut.lastIndexOf(" "));
  return `${short.replace(/[\s,;:]+$/, "")}${end > limit * 0.55 ? "." : "…"}`;
};

export const paragraphs = (text: string) =>
  text
    .split(/\r?\n(?:\s*\r?\n)?/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

const months: Record<string, string> = {
  jan: "January",
  feb: "February",
  mar: "March",
  apr: "April",
  may: "May",
  jun: "June",
  jul: "July",
  aug: "August",
  sep: "September",
  oct: "October",
  nov: "November",
  dec: "December",
};

const readMonth = (value: string) => {
  const match = /^([A-Za-z]{3})[a-z]*\.?\s+(\d{4})$/.exec(value.trim());
  const month = match ? months[match[1].toLowerCase()] : undefined;
  return match && month ? { month, year: match[2] } : null;
};

/** "Apr 2025 - Sep 2025" becomes "April to September 2025". */
export const readablePeriod = (value: string) => {
  const [from = "", to = ""] = value.split(/\s+[-–—]\s+/);
  const start = readMonth(from);
  if (!start || !to) return value;
  if (/^(present|now|today)$/i.test(to.trim())) {
    return `Since ${start.month} ${start.year}`;
  }
  const end = readMonth(to);
  if (!end) return value;
  return start.year === end.year
    ? `${start.month} to ${end.month} ${end.year}`
    : `${start.month} ${start.year} to ${end.month} ${end.year}`;
};

/** The same for a period in two fields, of which one can be missing. */
export const readableDates = (start: string, end: string) =>
  start && end
    ? readablePeriod(`${start} - ${end}`).replace(" - ", " to ")
    : start || end;

/** A stored name, for people: "link_url" becomes "Link url". */
export const fieldName = (key: string) => {
  const name = key.replaceAll("_", " ");
  return name.charAt(0).toUpperCase() + name.slice(1);
};
