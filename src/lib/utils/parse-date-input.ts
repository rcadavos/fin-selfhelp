import {
  DATE_INPUT_FILLER_WORDS,
  DATE_INPUT_MONTH_NAMES,
  DATE_INPUT_RELATIVE_DAYS,
  DATE_INPUT_WEEKDAY_NAMES,
  type DateInputOrder,
} from "@/lib/constants/calendar";
import type { DateFormatId } from "@/lib/user-preferences";

/** The order numbers come in for each date format a user can pick in Settings. */
export function dateInputOrderFor(format: DateFormatId): DateInputOrder {
  switch (format) {
    case "dmy":
    case "d-m-y":
    case "d_MMM_y":
    case "d_MMMM_y":
      return "dmy";
    case "ymd":
    case "y-m-d":
      return "ymd";
    default:
      return "mdy";
  }
}

/** A word that names a month by three or more of its leading letters, as a 0-based index. */
function monthFromWord(word: string): number | null {
  if (word.length < 3) return null;
  const i = DATE_INPUT_MONTH_NAMES.findIndex((names) => names.some((name) => name.startsWith(word)));
  return i === -1 ? null : i;
}

function isSkippableWord(word: string): boolean {
  if (DATE_INPUT_FILLER_WORDS.includes(word)) return true;
  return word.length >= 3 && DATE_INPUT_WEEKDAY_NAMES.some((name) => name.startsWith(word));
}

/** `27` → 2027. Any length but 2 or 4 digits is not a year. */
function expandYear(digits: string): number {
  if (digits.length === 4) return Number(digits);
  if (digits.length === 2) return 2000 + Number(digits);
  return Number.NaN;
}

function validDate(y: number, m: number, d: number): Date | null {
  if (![y, m, d].every(Number.isInteger)) return null;
  if (y < 1900 || y > 2199 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(y, m - 1, d);
  // Rejects dates that roll over, like 31 June.
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

export type ParseDateInputOptions = {
  /** Which number comes first in an all-digit date. */
  order: DateInputOrder;
  /** Supplies the month and year a typed date leaves out ("25", "Sep 25"). */
  reference: Date;
  /** "today", "tomorrow" and "yesterday" count from here. Defaults to now. */
  today?: Date;
};

/**
 * Reads a date typed by hand as a local calendar date, or returns null.
 *
 * Accepts `2027-09-25`, `09/25/2027` and `25/09/2027` (by `order`, but a first
 * number over 12 is read as the day), `09/25/27`, `20270925`, `Sep 25, 2027`,
 * `25 September 2027`, `Sept 25`, `25th of Sep`, `25` (that day of the reference
 * month), and today, tomorrow and yesterday, in English or Filipino.
 */
export function parseDateInput(input: string, { order, reference, today = new Date() }: ParseDateInputOptions): Date | null {
  const tokens = input.trim().toLowerCase().match(/[a-zñ]+|\d+/g);
  if (!tokens) return null;

  if (tokens.length === 1 && Object.hasOwn(DATE_INPUT_RELATIVE_DAYS, tokens[0])) {
    const offset = DATE_INPUT_RELATIVE_DAYS[tokens[0]];
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
  }

  const nums: string[] = [];
  let monthWord: number | null = null;
  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      nums.push(token);
      continue;
    }
    const m = monthFromWord(token);
    if (m !== null) {
      if (monthWord !== null) return null;
      monthWord = m;
      continue;
    }
    if (!isSkippableWord(token)) return null;
  }

  let y: number | undefined;
  let m: number;
  let d: number;

  if (monthWord !== null) {
    m = monthWord + 1;
    const rest = [...nums];
    const yearAt = rest.findIndex((n) => n.length === 4);
    if (yearAt !== -1) y = Number(rest.splice(yearAt, 1)[0]);
    if (rest.length === 0 || rest.length > 2 || rest.some((n) => n.length > 2)) return null;
    d = Number(rest[0]);
    if (rest.length === 2) {
      if (y !== undefined) return null;
      y = expandYear(rest[1]);
    }
  } else if (nums.length === 1) {
    const n = nums[0];
    if (n.length <= 2) {
      d = Number(n);
      m = reference.getMonth() + 1;
      y = reference.getFullYear();
    } else if (n.length === 8) {
      const [a, b, c] = order === "ymd" ? [n.slice(0, 4), n.slice(4, 6), n.slice(6)] : [n.slice(0, 2), n.slice(2, 4), n.slice(4)];
      if (order === "ymd") [y, m, d] = [Number(a), Number(b), Number(c)];
      else if (order === "dmy") [d, m, y] = [Number(a), Number(b), Number(c)];
      else [m, d, y] = [Number(a), Number(b), Number(c)];
    } else {
      return null;
    }
  } else if (nums.length === 2 || nums.length === 3) {
    const [a, b, c] = nums;
    if (nums.length === 3 && (a.length === 4 || order === "ymd")) {
      [y, m, d] = [expandYear(a), Number(b), Number(c)];
    } else {
      if (a.length > 2 || b.length > 2) return null;
      [m, d] = order === "dmy" ? [Number(b), Number(a)] : [Number(a), Number(b)];
      if (c !== undefined) y = expandYear(c);
    }
    // 25/09 can only be day-first, whatever the setting says.
    if (m > 12 && d <= 12) [m, d] = [d, m];
  } else {
    return null;
  }

  return validDate(y ?? reference.getFullYear(), m, d);
}
