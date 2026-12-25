import jalaali from "jalaali-js";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const PERSIAN_TWO_DIGITS = new Intl.NumberFormat("fa-IR", {
  useGrouping: false,
  minimumIntegerDigits: 2,
});

function toLatinDigits(value: string) {
  return value.replace(/[۰-۹]/g, (digit) =>
    String(PERSIAN_DIGITS.indexOf(digit)),
  );
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/**
 * Promotion dates are stored as ISO timestamps by the API. Older browser-only
 * drafts use `YYYY/MM/DD HH:mm` in Jalali; both formats remain readable.
 */
export function formatPromotionDateTime(value?: string | null) {
  if (!value) return "بدون زمان‌بندی";

  const normalized = toLatinDigits(value.trim());
  const jalali = normalized.match(
    /^(\d{4})\/(\d{1,2})\/(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?$/,
  );

  if (jalali) {
    const [, year, month, day, hour = "0", minute = "0"] = jalali;
    const date =
      `${Number(year).toLocaleString("fa-IR")}/` +
      `${PERSIAN_TWO_DIGITS.format(Number(month))}/` +
      `${PERSIAN_TWO_DIGITS.format(Number(day))}`;
    const time =
      `${PERSIAN_TWO_DIGITS.format(Number(hour))}:` +
      `${PERSIAN_TWO_DIGITS.format(Number(minute))}`;
    return `${date}، ${time}`;
  }

  const parsed = new Date(normalized);
  if (!Number.isFinite(parsed.getTime())) return "زمان نامعتبر";

  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(parsed);
}

export function siteIsoToJalaliDateTime(
  value: string,
  timeZone = "Asia/Tehran",
) {
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(parsed);

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value || 0);

  const year = read("year");
  const month = read("month");
  const day = read("day");
  const hour = read("hour");
  const minute = read("minute");

  if (!year || !month || !day) return "";

  return `${year}/${pad(month)}/${pad(day)} ${pad(hour)}:${pad(minute)}`;
}

export function jalaliDateTimeToSiteIso(value: string, timeZone: string) {
  const match = toLatinDigits(value.trim()).match(
    /^(\d{4})\/(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})$/,
  );
  if (!match) return null;

  const [, year, month, day, hour, minute] = match;

  try {
    const gregorian = jalaali.toGregorian(
      Number(year),
      Number(month),
      Number(day),
    );
    const wallClockUtc = Date.UTC(
      gregorian.gy,
      gregorian.gm - 1,
      gregorian.gd,
      Number(hour),
      Number(minute),
    );

    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(wallClockUtc));

    const field = (name: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((part) => part.type === name)?.value || 0);

    const offset =
      Date.UTC(
        field("year"),
        field("month") - 1,
        field("day"),
        field("hour"),
        field("minute"),
      ) - wallClockUtc;

    return new Date(wallClockUtc - offset).toISOString();
  } catch {
    return null;
  }
}
