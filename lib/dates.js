import { DateTime } from "luxon";

export const zone = "America/New_York";

// Front matter and filenames give New York wall-clock time, with no offset.
export function parseDate(value, file = "") {
  if (value instanceof Date) return DateTime.fromJSDate(value, { zone: "utc" }).setZone(zone, { keepLocalTime: true });
  const text = value || file.match(/\d{4}-\d{2}-\d{2}/)?.[0];
  return text && DateTime.fromISO(String(text).trim().replace(" ", "T"), { zone });
}

const local = (date) => (date instanceof Date ? DateTime.fromJSDate(date, { zone }) : parseDate(date));
export const iso = (date) => local(date).toISO({ suppressMilliseconds: true });
export const day = (date) => date && local(date).toISODate();
export const longDate = (date) => local(date).toFormat("LLLL d, yyyy", { locale: "en-US" });
export const rfc822 = (date) => local(date).toRFC2822();
