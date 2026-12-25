"use client";
import Button from "@/components/ui/Button";

import { useCallback, useEffect, useMemo, useState } from "react";
import jalaali from "jalaali-js";
import Link from "next/link";
import { clubApi } from "@/lib/club-api";
import { THEME_COLORS } from "@/constants/themeColors";
import PageHeader from "@/components/ui/PageHeader";
import InputField from "@/components/ui/InputField";
import ValidationError from "@/components/ui/ValidationError";
import { Skeleton } from "@/components/ui/Skeleton";

const MONTH_NAMES = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

type Occasion = {
  id: string;
  title: string;
  description?: string | null;
  month: number;
  day: number;
  isSystem: boolean;
};

function daysInJalaaliMonth(jy: number, jm: number) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return jalaali.isLeapJalaaliYear(jy) ? 30 : 29;
}

/** Saturday-first weekday index for a Jalali date */
function jalaliWeekdaySatFirst(jy: number, jm: number, jd: number) {
  const g = jalaali.toGregorian(jy, jm, jd);
  const d = new Date(g.gy, g.gm - 1, g.gd);
  // JS: 0=Sun ... 6=Sat → Sat-first: 0=Sat
  return (d.getDay() + 1) % 7;
}

function toGregorianIso(jy: number, jm: number, jd: number) {
  const g = jalaali.toGregorian(jy, jm, jd);
  const d = new Date(Date.UTC(g.gy, g.gm - 1, g.gd, 0, 0, 0));
  return d.toISOString();
}

export default function OccasionCalendar() {
  const now = jalaali.toJalaali(new Date());
  const [jy, setJy] = useState(now.jy);
  const [jm, setJm] = useState(now.jm);
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalDay, setModalDay] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = (await clubApi.listOccasions(jm)) as Occasion[];
      setOccasions(data);
    } catch (e: any) {
      setError(e.message || "خطا در بارگذاری تقویم");
    } finally {
      setLoading(false);
    }
  }, [jm]);

  useEffect(() => {
    load();
  }, [load]);

  const byDay = useMemo(() => {
    const map = new Map<number, Occasion[]>();
    occasions.forEach((o) => {
      if (o.month !== jm) return;
      const list = map.get(o.day) || [];
      list.push(o);
      map.set(o.day, list);
    });
    return map;
  }, [occasions, jm]);

  const cells = useMemo(() => {
    const dim = daysInJalaaliMonth(jy, jm);
    const offset = jalaliWeekdaySatFirst(jy, jm, 1);
    const out: Array<number | null> = [];
    for (let i = 0; i < offset; i++) out.push(null);
    for (let d = 1; d <= dim; d++) out.push(d);
    while (out.length % 7 !== 0) out.push(null);
    return out;
  }, [jy, jm]);

  const prevMonth = () => {
    if (jm === 1) {
      setJm(12);
      setJy((y) => y - 1);
    } else setJm((m) => m - 1);
  };
  const nextMonth = () => {
    if (jm === 12) {
      setJm(1);
      setJy((y) => y + 1);
    } else setJm((m) => m + 1);
  };

  const createFestival = async (day: number, occasion?: Occasion) => {
    try {
      setSaving(true);
      setError(null);
      const startAt = toGregorianIso(jy, jm, day);
      const endDay = Math.min(day + 7, daysInJalaaliMonth(jy, jm));
      const endAt = toGregorianIso(jy, jm, endDay);
      await clubApi.createCampaign({
        title: occasion
          ? `جشنواره ${occasion.title}`
          : title.trim() || `جشنواره ${day} ${MONTH_NAMES[jm - 1]}`,
        type: "festival",
        startAt,
        endAt,
        occasionId: occasion?.id,
        status: "active",
        description: occasion?.description || undefined,
      });
      setModalDay(null);
      setTitle("");
      alert("جشنواره/کمپین ساخته شد");
    } catch (e: any) {
      setError(e.message || "ساخت کمپین ناموفق بود");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-border-base bg-bg-panel-alt p-4 sm:p-5">
      <PageHeader
        title="تقویم مناسبتی"
        subtitle="ماه‌به‌ماه جلالی — روی روز کلیک کنید و جشنواره بسازید"
        actions={
          <div className="flex items-center gap-2">
            <Button type="button" onClick={prevMonth} variant="secondary" size="sm" hideIcon className="px-3 py-1.5">
              ماه قبل
            </Button>
            <span className="min-w-[140px] text-center font-bold text-text-primary">
              {MONTH_NAMES[jm - 1]} {jy.toLocaleString("fa-IR")}
            </span>
            <Button type="button" onClick={nextMonth} variant="secondary" size="sm" hideIcon className="px-3 py-1.5">
              ماه بعد
            </Button>
          </div>
        }
      />

      <ValidationError
        show={!!error}
        message={error || ""}
        type="error"
        position="inline"
        onClose={() => setError(null)}
      />

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-text-muted">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1 font-medium">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, idx) => {
              if (day == null) {
                return <div key={`e-${idx}`} className="min-h-[72px]" />;
              }
              const list = byDay.get(day) || [];
              const isToday =
                day === now.jd && jm === now.jm && jy === now.jy;
              return (
                <button key={day} type="button" onClick={() => { setModalDay(day); setTitle(list[0]?.title ? `جشنواره ${list[0].title}` : ""); }} className={`min-h-[72px] rounded-lg border p-1.5 text-right transition hover:border-[${THEME_COLORS.brand800}] ${ isToday ? "border-[color:var(--brand)] bg-[color:var(--brand)]/5" : "border-border-base bg-bg-page" }`} style={ isToday ? { borderColor: THEME_COLORS.brand800 } : undefined }>
                  <div className="text-sm font-bold text-text-primary">
                    {day.toLocaleString("fa-IR")}
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {list.slice(0, 2).map((o) => (
                      <div
                        key={o.id}
                        className="truncate rounded bg-amber-500/15 px-1 text-[10px] text-amber-800 dark:text-amber-200"
                        title={o.title}
                      >
                        {o.title}
                      </div>
                    ))}
                    {list.length > 2 && (
                      <div className="text-[10px] text-text-muted">
                        +{(list.length - 2).toLocaleString("fa-IR")}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {modalDay != null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border-base bg-bg-panel-alt p-5 shadow-xl">
            <h4 className="mb-3 text-base font-bold text-text-primary">
              ساخت جشنواره — {modalDay.toLocaleString("fa-IR")}{" "}
              {MONTH_NAMES[jm - 1]}
            </h4>
            {(byDay.get(modalDay) || []).length > 0 && (
              <ul className="mb-3 space-y-1 text-sm text-text-muted">
                {(byDay.get(modalDay) || []).map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-2">
                    <span>{o.title}</span>
                    <Button type="button" disabled={saving} onClick={() => createFestival(modalDay, o)} variant="primary" size="sm" hideIcon className="px-2 py-1">
                      ساخت روی این مناسبت
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mb-3">
              <InputField
                label="عنوان جشنواره سفارشی"
                placeholder="مثلاً جشنواره نوروز"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={saving} onClick={() => createFestival(modalDay)} variant="primary" hideIcon className="px-3 py-2">
                {saving ? "..." : "ساخت سریع"}
              </Button>
              <Link
                href={`/campaigns/new-campaigns?date=${encodeURIComponent(toGregorianIso(jy, jm, modalDay))}&title=${encodeURIComponent(title || `جشنواره ${modalDay} ${MONTH_NAMES[jm - 1]}`)}`}
                className="rounded-lg border border-border-base px-3 py-2 text-sm font-semibold"
              >
                فرم کامل کمپین
              </Link>
              <Button type="button" onClick={() => setModalDay(null)} variant="secondary" hideIcon className="px-3 py-2">
                بستن
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
