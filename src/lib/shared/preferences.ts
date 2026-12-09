/**
 * Display preferences — how dates, times, money and numbers are shown — and their
 * option lists, shared by the web app and the mobile app (`@shared/preferences`).
 *
 * They live on `profiles.user_preferences` beside the app mode and the notification
 * switches; the web's full `UserPreferences` is in `src/lib/user-preferences.ts`.
 *
 * Everything under `src/lib/shared/` is bundled by both Next.js and Metro: no runtime
 * package imports, relative imports only.
 */

import { DEFAULT_NUMBER_FORMAT_PREFS, type NumberGroupingId } from "./number-format";

export type DateFormatId =
  | "mdy"
  | "dmy"
  | "ymd"
  | "d_MMM_y"
  | "MMMM_D_YYYY"
  | "m-d-y"
  | "d-m-y"
  | "y-m-d"
  | "MMM_d_y"
  | "d_MMMM_y";
export type TimeFormatId = "12h" | "24h";
export type LanguageId = "en" | "fil";

export type DisplayPreferences = {
  dateFormat: DateFormatId;
  timeFormat: TimeFormatId;
  currency: string;
  language: LanguageId;
  numberGrouping: NumberGroupingId;
};

export const DEFAULT_DISPLAY_PREFERENCES: DisplayPreferences = {
  dateFormat: "mdy",
  timeFormat: "12h",
  currency: DEFAULT_NUMBER_FORMAT_PREFS.currency,
  language: DEFAULT_NUMBER_FORMAT_PREFS.language,
  numberGrouping: DEFAULT_NUMBER_FORMAT_PREFS.numberGrouping,
};

export const DATE_FORMAT_OPTIONS: { value: DateFormatId; label: string }[] = [
  { value: "mdy", label: "MM/DD/YYYY (US-style)" },
  { value: "dmy", label: "DD/MM/YYYY" },
  { value: "ymd", label: "YYYY-MM-DD (ISO-style)" },
  { value: "m-d-y", label: "MM-DD-YYYY" },
  { value: "d-m-y", label: "DD-MM-YYYY" },
  { value: "y-m-d", label: "YYYY/MM/DD" },
  { value: "d_MMM_y", label: "DD MMM YYYY (e.g. 11 Apr 2026)" },
  { value: "MMM_d_y", label: "MMM DD, YYYY (e.g. Apr 11, 2026)" },
  { value: "d_MMMM_y", label: "DD MMMM YYYY (e.g. 11 April 2026)" },
  { value: "MMMM_D_YYYY", label: "MMMM D, YYYY (e.g. April 12, 2026)" },
];

/** `short` is the sample alone, for a two-way switch where the full label does not fit. */
export const TIME_FORMAT_OPTIONS: { value: TimeFormatId; label: string; short: string }[] = [
  { value: "12h", label: "12-hour (1:30 PM)", short: "1:30 PM" },
  { value: "24h", label: "24-hour (13:30)", short: "13:30" },
];

/** `symbol` is the sign shown on a currency chip: "S$" and "A$" keep the dollars apart. */
export const CURRENCY_OPTIONS: { value: string; label: string; symbol: string }[] = [
  { value: "PHP", label: "PHP — Philippine peso", symbol: "₱" },
  { value: "USD", label: "USD — US dollar", symbol: "$" },
  { value: "EUR", label: "EUR — Euro", symbol: "€" },
  { value: "GBP", label: "GBP — British pound", symbol: "£" },
  { value: "JPY", label: "JPY — Japanese yen", symbol: "¥" },
  { value: "SGD", label: "SGD — Singapore dollar", symbol: "S$" },
  { value: "AUD", label: "AUD — Australian dollar", symbol: "A$" },
];

export const LANGUAGE_OPTIONS: { value: LanguageId; label: string; short: string }[] = [
  { value: "en", label: "English", short: "English" },
  { value: "fil", label: "Filipino (dates / numbers locale)", short: "Filipino" },
];

export const NUMBER_GROUPING_OPTIONS: { value: NumberGroupingId; label: string; example: string; short: string }[] = [
  { value: "comma", label: "Comma thousands (1,000)", example: "1,234", short: "1,234.56" },
  { value: "dot", label: "Dot thousands (1.000)", example: "1.234", short: "1.234,56" },
];

const DATE_FORMAT_SET = new Set<string>(DATE_FORMAT_OPTIONS.map((o) => o.value));
const TIME_FORMAT_SET = new Set<string>(TIME_FORMAT_OPTIONS.map((o) => o.value));
const NUMBER_GROUPING_SET = new Set<string>(NUMBER_GROUPING_OPTIONS.map((o) => o.value));
const LANGUAGE_SET = new Set<string>(LANGUAGE_OPTIONS.map((o) => o.value));

/** The display preferences in a raw `profiles.user_preferences` value, invalid keys dropped. */
export function normalizeDisplayPreferences(raw: unknown): DisplayPreferences {
  const base: DisplayPreferences = { ...DEFAULT_DISPLAY_PREFERENCES };
  if (!raw || typeof raw !== "object") return base;
  const o = raw as Record<string, unknown>;

  if (typeof o.dateFormat === "string" && DATE_FORMAT_SET.has(o.dateFormat)) {
    base.dateFormat = o.dateFormat as DateFormatId;
  }
  if (typeof o.timeFormat === "string" && TIME_FORMAT_SET.has(o.timeFormat)) {
    base.timeFormat = o.timeFormat as TimeFormatId;
  }
  if (typeof o.numberGrouping === "string" && NUMBER_GROUPING_SET.has(o.numberGrouping)) {
    base.numberGrouping = o.numberGrouping as NumberGroupingId;
  }
  if (typeof o.language === "string" && LANGUAGE_SET.has(o.language)) {
    base.language = o.language as LanguageId;
  }
  if (typeof o.currency === "string" && /^[A-Z]{3}$/i.test(o.currency)) {
    base.currency = o.currency.toUpperCase();
  }
  return base;
}

/**
 * Whether the stored preferences name a currency. New accounts store `{}` (or only an
 * app mode), so this is false until the user, or a save of every preference, picks one.
 */
export function hasSavedCurrency(raw: unknown): boolean {
  return Boolean(raw && typeof raw === "object" && typeof (raw as Record<string, unknown>).currency === "string");
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function dateLocale(language: LanguageId): string {
  return language === "fil" ? "fil-PH" : "en-PH";
}

export function formatDateWithPreferences(
  input: Date | string,
  prefs: Pick<DisplayPreferences, "dateFormat" | "language">
): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "—";
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const locale = dateLocale(prefs.language);
  switch (prefs.dateFormat) {
    case "dmy":
      return `${pad2(day)}/${pad2(m)}/${y}`;
    case "m-d-y":
      return `${pad2(m)}-${pad2(day)}-${y}`;
    case "d-m-y":
      return `${pad2(day)}-${pad2(m)}-${y}`;
    case "ymd":
      return `${y}-${pad2(m)}-${pad2(day)}`;
    case "y-m-d":
      return `${y}/${pad2(m)}/${pad2(day)}`;
    case "d_MMM_y":
      return d.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
    case "MMM_d_y":
      return d.toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" });
    case "d_MMMM_y":
      return d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
    case "MMMM_D_YYYY":
      return d.toLocaleDateString(locale, { month: "long", day: "numeric", year: "numeric" });
    case "mdy":
    default:
      return `${pad2(m)}/${pad2(day)}/${y}`;
  }
}

export function formatTimeWithPreferences(
  input: Date | string,
  prefs: Pick<DisplayPreferences, "timeFormat" | "language">
): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "—";
  const locale = dateLocale(prefs.language);
  if (prefs.timeFormat === "24h") {
    return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
  }
  return d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit", hour12: true });
}
