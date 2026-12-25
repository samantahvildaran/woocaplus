import jalaali from "jalaali-js";

/** `1403/01/15 14:30` or ISO → Date */
export function parseJalaliDateTime(value: string): Date | null {
  if (!value?.trim()) return null;

  // Gregorian ISO / YYYY-MM-DD
  if (value.includes("T") || /^\d{4}-\d{2}-\d{2}/.test(value.trim())) {
    const d = new Date(value);
    if (Number.isFinite(d.getTime())) return d;
  }

  const m = value
    .trim()
    .match(
      /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})(?:\s+(\d{1,2}):(\d{1,2}))?$/,
    );
  if (!m) return null;

  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const hh = Number(m[4] || 0);
  const mm = Number(m[5] || 0);

  // Jalali years are typically 1200–1600
  if (y >= 1200 && y <= 1600) {
    const g = jalaali.toGregorian(y, mo, d);
    return new Date(g.gy, g.gm - 1, g.gd, hh, mm, 0, 0);
  }

  return new Date(y, mo - 1, d, hh, mm, 0, 0);
}

export function jalaliDateTimeToIso(value: string, fallbackMs = Date.now()) {
  return (parseJalaliDateTime(value) || new Date(fallbackMs)).toISOString();
}

export function isoToJalaliDateTime(iso?: string | Date | null): string {
  if (!iso) return "";
  const d = iso instanceof Date ? iso : new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  const j = jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${j.jy}/${String(j.jm).padStart(2, "0")}/${String(j.jd).padStart(2, "0")} ${hh}:${mm}`;
}

export function campaignKindToApi(kind: string | null | undefined) {
  switch (kind) {
    case "welcome":
    case "خوش‌آمدگویی":
      return "festival";
    case "winback":
    case "بازگشت مشتری":
      return "promotion";
    case "birthday":
    case "تولد":
    case "هدیه":
      return "birthday";
    case "abandoned_cart":
    case "سبد رهاشده":
    case "referral":
    case "دعوت دوستان":
    case "profile_completion":
    case "تکمیل پروفایل":
    case "چالش":
      return "custom";
    case "امتیاز دوبل":
      return "promotion";
    case "تخفیف":
      return "festival";
    case "custom":
    case "promotion":
    case "festival":
      return kind;
    default:
      return "festival";
  }
}

/** @deprecated از campaignKindToApi استفاده کنید */
export function campaignTypeToApi(t: string | null | undefined) {
  return campaignKindToApi(t);
}

export function campaignStatusToApi(s: string | null | undefined) {
  if (s === "زمان‌بندی" || s === "draft") return "draft";
  if (s === "متوقف" || s === "paused") return "paused";
  if (s === "تمام‌شده" || s === "ended") return "ended";
  if (s === "فعال" || s === "active") return "active";
  return "active";
}

export function serializeFilters(filters: Record<string, any>) {
  const out: Record<string, any> = {};
  Object.entries(filters).forEach(([k, v]) => {
    if (v instanceof Set) out[k] = Array.from(v);
    else out[k] = v;
  });
  return out;
}

export function deserializeFilters(
  raw: Record<string, any> | undefined,
  defaults: Record<string, any>,
) {
  if (!raw) return defaults;
  const out: Record<string, any> = { ...defaults };
  Object.keys(defaults).forEach((k) => {
    if (raw[k] === undefined) return;
    if (defaults[k] instanceof Set) {
      out[k] = new Set(Array.isArray(raw[k]) ? raw[k] : []);
    } else {
      out[k] = raw[k];
    }
  });
  return out;
}
