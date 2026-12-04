/** Years on one page of the calendar's year picker (a 3 × 4 grid). */
export const CALENDAR_YEARS_PER_PAGE = 12;

/** Slot the year you are browsing takes on a freshly opened year page: 4 is the middle of the second row. */
export const CALENDAR_YEAR_PAGE_LEAD = 4;

/** How far, and how fast, the weeks slide in when the month changes. */
export const CALENDAR_MONTH_SLIDE_PX = 14;
export const CALENDAR_MONTH_SLIDE_MS = 240;
/** Delay between one week row and the next, so a new month settles in top to bottom. */
export const CALENDAR_ROW_STAGGER_MS = 14;
export const CALENDAR_SLIDE_EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Which number comes first when a typed date is all digits, as `09/10/2027`. */
export type DateInputOrder = "mdy" | "dmy" | "ymd";

/** Placeholder a date field shows while you type into it. */
export const DATE_INPUT_HINT: Record<DateInputOrder, string> = {
  mdy: "MM/DD/YYYY",
  dmy: "DD/MM/YYYY",
  ymd: "YYYY-MM-DD",
};

/**
 * Month names a typed date may use, January first: English, Filipino, then Spanish
 * spellings that show up in Filipino writing. Any three or more leading letters match.
 */
export const DATE_INPUT_MONTH_NAMES: readonly (readonly string[])[] = [
  ["january", "enero"],
  ["february", "pebrero", "febrero"],
  ["march", "marso", "marzo"],
  ["april", "abril"],
  ["may", "mayo"],
  ["june", "hunyo", "junio"],
  ["july", "hulyo", "julio"],
  ["august", "agosto"],
  ["september", "setyembre", "septiembre"],
  ["october", "oktubre", "octubre"],
  ["november", "nobyembre", "noviembre"],
  ["december", "disyembre", "diciembre"],
];

/** Weekday names a typed date may carry ("Sat, Sep 25"). They are skipped, not checked. */
export const DATE_INPUT_WEEKDAY_NAMES: readonly string[] = [
  "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday",
  "linggo", "lunes", "martes", "miyerkules", "huwebes", "biyernes", "sabado",
];

/** Small words a typed date may carry ("25th of September"). They are skipped. */
export const DATE_INPUT_FILLER_WORDS: readonly string[] = ["st", "nd", "rd", "th", "of", "the", "on", "ng", "sa", "de"];

/** Words for a day counted from today. */
export const DATE_INPUT_RELATIVE_DAYS: Readonly<Record<string, number>> = {
  today: 0,
  now: 0,
  ngayon: 0,
  tomorrow: 1,
  tmrw: 1,
  bukas: 1,
  yesterday: -1,
  kahapon: -1,
};
