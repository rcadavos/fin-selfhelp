/**
 * A first guess at the user's currency from where their phone or browser says they are,
 * for the setup screen's default. Shared by the web app and the mobile app
 * (`@shared/region-currency`): no runtime package imports, relative imports only.
 *
 * The time zone is tried first: many people in the Philippines run their browser or
 * phone in US English, so "en-US" alone would wrongly suggest dollars there. The
 * locale's region is the fallback for zones not listed here (and for "UTC").
 *
 * Only currencies in `CURRENCY_OPTIONS` are ever returned; anything else is `null` and
 * the caller keeps its default.
 */

import { CURRENCY_OPTIONS } from "./preferences";

const EURO_ZONES = [
  "Europe/Amsterdam", "Europe/Andorra", "Europe/Athens", "Europe/Berlin", "Europe/Bratislava",
  "Europe/Brussels", "Europe/Busingen", "Europe/Dublin", "Europe/Helsinki", "Europe/Lisbon",
  "Europe/Ljubljana", "Europe/Luxembourg", "Europe/Madrid", "Europe/Malta", "Europe/Mariehamn",
  "Europe/Monaco", "Europe/Nicosia", "Europe/Paris", "Europe/Podgorica", "Europe/Riga",
  "Europe/Rome", "Europe/San_Marino", "Europe/Tallinn", "Europe/Vatican", "Europe/Vienna",
  "Europe/Vilnius", "Europe/Zagreb", "Asia/Nicosia", "Asia/Famagusta", "Atlantic/Azores",
  "Atlantic/Canary", "Atlantic/Madeira", "Africa/Ceuta",
];

const US_DOLLAR_ZONES = [
  "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Phoenix",
  "America/Anchorage", "America/Adak", "America/Boise", "America/Detroit", "America/Juneau",
  "America/Metlakatla", "America/Nome", "America/Sitka", "America/Yakutat", "America/Menominee",
  "America/Indianapolis", "America/Louisville", "America/Puerto_Rico", "America/St_Thomas",
  "America/Guayaquil", "America/El_Salvador", "Pacific/Honolulu", "Pacific/Guam", "Pacific/Saipan",
  "Pacific/Pago_Pago",
];

const TIME_ZONE_CURRENCY: Record<string, string> = {
  "Asia/Manila": "PHP",
  "Asia/Singapore": "SGD",
  "Asia/Tokyo": "JPY",
  "Europe/London": "GBP",
  "Europe/Belfast": "GBP",
  "Europe/Guernsey": "GBP",
  "Europe/Isle_of_Man": "GBP",
  "Europe/Jersey": "GBP",
  ...Object.fromEntries(EURO_ZONES.map((zone) => [zone, "EUR"])),
  ...Object.fromEntries(US_DOLLAR_ZONES.map((zone) => [zone, "USD"])),
};

/** Whole families of zones: every Australian zone, and the US sub-regions. */
const TIME_ZONE_PREFIX_CURRENCY: [prefix: string, currency: string][] = [
  ["Australia/", "AUD"],
  ["America/Indiana/", "USD"],
  ["America/Kentucky/", "USD"],
  ["America/North_Dakota/", "USD"],
  ["US/", "USD"],
];

const EURO_REGIONS = [
  "AT", "BE", "HR", "CY", "EE", "FI", "FR", "DE", "GR", "IE", "IT", "LV", "LT", "LU",
  "MT", "NL", "PT", "SK", "SI", "ES", "AD", "MC", "SM", "VA", "ME",
];

const REGION_CURRENCY: Record<string, string> = {
  PH: "PHP",
  US: "USD",
  PR: "USD",
  GU: "USD",
  EC: "USD",
  SV: "USD",
  GB: "GBP",
  JP: "JPY",
  SG: "SGD",
  AU: "AUD",
  ...Object.fromEntries(EURO_REGIONS.map((region) => [region, "EUR"])),
};

/** A locale with no region still says something when its language is one country's. */
const LANGUAGE_CURRENCY: Record<string, string> = {
  fil: "PHP",
  tl: "PHP",
  ja: "JPY",
};

const SUPPORTED = new Set(CURRENCY_OPTIONS.map((o) => o.value));

function supported(currency: string | undefined): string | null {
  return currency && SUPPORTED.has(currency) ? currency : null;
}

function currencyFromTimeZone(timeZone: string): string | null {
  const exact = supported(TIME_ZONE_CURRENCY[timeZone]);
  if (exact) return exact;
  const family = TIME_ZONE_PREFIX_CURRENCY.find(([prefix]) => timeZone.startsWith(prefix));
  return supported(family?.[1]);
}

/** "en-US", "en_PH", "zh-Hant-TW" → their region; "fil" → its language's country. */
function currencyFromLocale(locale: string): string | null {
  const parts = locale.split(/[-_]/);
  const region = parts.slice(1).find((part) => /^[A-Za-z]{2}$/.test(part));
  if (region) return supported(REGION_CURRENCY[region.toUpperCase()]);
  return supported(LANGUAGE_CURRENCY[parts[0].toLowerCase()]);
}

export function currencyFromRegion({
  timeZone,
  locales = [],
}: {
  timeZone?: string | null;
  locales?: readonly string[];
}): string | null {
  if (timeZone) {
    const fromZone = currencyFromTimeZone(timeZone);
    if (fromZone) return fromZone;
  }
  for (const locale of locales) {
    const fromLocale = currencyFromLocale(locale);
    if (fromLocale) return fromLocale;
  }
  return null;
}

/**
 * The guess for this device: its time zone, then `locales` (the web passes
 * `navigator.languages`), then the JS engine's own locale. `null` when none of them
 * points at a supported currency.
 */
export function detectRegionCurrency(locales: readonly string[] = []): string | null {
  let timeZone: string | undefined;
  let engineLocale: string | undefined;
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions();
    timeZone = resolved.timeZone;
    engineLocale = resolved.locale;
  } catch {
    // No Intl time zone support: the locales still help.
  }
  return currencyFromRegion({ timeZone, locales: engineLocale ? [...locales, engineLocale] : locales });
}
