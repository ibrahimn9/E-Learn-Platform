import i18n from "../i18n";

/** The locale of the interface, for dates and numbers: "en-GB", "fr-FR" or "ar-DZ" (Latin digits). */
export const uiLocale = () =>
  ({ en: "en-GB", fr: "fr-FR", ar: "ar-DZ" })[i18n.resolvedLanguage] ?? "en-GB";

/**
 * "20 Feb 2024, 09:30" in the interface's language.
 * @param {string | number | Date} value
 * @param {Intl.DateTimeFormatOptions} [options]
 */
export const formatDateTime = (value, options = { dateStyle: "medium", timeStyle: "short" }) =>
  new Date(value).toLocaleString(uiLocale(), options);

/**
 * "20 Feb 2024" in the interface's language.
 * @param {string | number | Date} value
 * @param {Intl.DateTimeFormatOptions} [options]
 */
export const formatDate = (value, options = { dateStyle: "medium" }) =>
  new Date(value).toLocaleDateString(uiLocale(), options);

/** Now as a `datetime-local` value (local time, to the minute), e.g. for a `min`. */
export const nowLocalInput = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset(), 0, 0);
  return now.toISOString().slice(0, 16);
};

/** A `datetime-local` value (no time zone) as the absolute instant the API expects. */
export const localInputToIso = (value) => new Date(value).toISOString();

/** A week named by its Monday: "2024-02-19" → "19 Feb", in the interface's language. */
export const weekLabel = (week) =>
  new Date(`${week}T00:00:00Z`).toLocaleDateString(uiLocale(), {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

/** @type {[Intl.RelativeTimeFormatUnit, number][]} */
const UNITS = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "just now", "5 minutes ago", "yesterday", "3 weeks ago", in the interface's language. */
export const timeAgo = (date, now = new Date()) => {
  const seconds = Math.round((new Date(date).getTime() - now.getTime()) / 1000);
  const format = new Intl.RelativeTimeFormat(uiLocale(), { numeric: "auto" });
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return format.format(Math.trunc(seconds / size), unit);
  }
  return i18n.t("just now");
};
