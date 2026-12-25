"use client";

import { useEffect, useState } from "react";
import { BrainCircuit, Sparkles } from "lucide-react";
import { THEME_COLORS } from "@/constants/themeColors";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { clubApi } from "@/lib/club-api";

type SuggestionCard = {
  id: string;
  title: string;
  analysis: string;
  stockStatus: string;
  action: string;
  priority: "high" | "medium" | "low";
  campaignPrefill: { title: string };
};

const MONITORING_STEPS = [
  {
    stage: "تحلیل تاریخچه",
    desc: "بررسی فروش همان بازه در سال(های) قبل برای هر دسته محصول",
  },
  {
    stage: "تحلیل روند فعلی",
    desc: "مقایسه بازدید/جستجوی سایت در روزهای اخیر با الگوی سال قبل",
  },
  {
    stage: "تحلیل موجودی",
    desc: "بررسی اینکه موجودی محصولات پرفروش فصلی کافی است یا نه",
  },
  {
    stage: "پیش‌بینی",
    desc: "تخمین حجم تقاضا برای X روز آینده",
  },
  {
    stage: "تولید پیشنهاد",
    desc: "ساخت خروجی قابل‌فهم برای ادمین (نه فقط عدد خام)",
  },
];

const PRIORITY_STYLE = {
  high: {
    label: "اولویت بالا",
    border: "border-danger/40",
    bg: "bg-danger/10",
    text: "text-danger",
  },
  medium: {
    label: "اولویت متوسط",
    border: "border-warn/40",
    bg: "bg-warn/10",
    text: "text-warn",
  },
  low: {
    label: "اولویت پایین",
    border: "border-success/40",
    bg: "bg-success/10",
    text: "text-success",
  },
} as const;

export default function SeasonalAiSuggestions() {
  const [cards, setCards] = useState<SuggestionCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        // پیشنهادات فصلی فقط از API واقعی؛ در نبود endpoint، لیست خالی می‌ماند.
        const fetchSuggestions = (clubApi as any).seasonalSuggestions;
        const res =
          typeof fetchSuggestions === "function"
            ? await fetchSuggestions().catch(() => null)
            : null;
        if (cancelled) return;
        const rows = Array.isArray(res?.items)
          ? res.items
          : Array.isArray(res)
            ? res
            : [];
        setCards(rows);
      } catch {
        if (!cancelled) setCards([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <BrainCircuit size={18} style={{ color: THEME_COLORS.brand800 }} />
          <h2 className="text-sm font-bold text-text-primary">
            نحوه کار هوش مصنوعی (منطق پایش)
          </h2>
        </div>
        <ol className="space-y-3">
          {MONITORING_STEPS.map((step, i) => (
            <li
              key={step.stage}
              className="flex gap-3 rounded-xl border border-border-base bg-bg-panel px-4 py-3"
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: THEME_COLORS.brand800 }}
              >
                {(i + 1).toLocaleString("fa-IR")}
              </span>
              <div>
                <p className="text-sm font-semibold text-text-primary">
                  {step.stage}
                </p>
                <p className="mt-1 text-xs leading-6 text-text-muted">
                  {step.desc}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles size={18} style={{ color: THEME_COLORS.brand800 }} />
          <h2 className="text-sm font-bold text-text-primary">
            کارت‌های پیشنهاد
          </h2>
        </div>

        {loading ? (
          <div className="space-y-3">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : cards.length === 0 ? (
          <div className="rounded-2xl border border-border-base bg-bg-panel-alt px-5 py-10 text-center">
            <p className="text-sm font-semibold text-text-primary">
              پیشنهادی برای نمایش وجود ندارد
            </p>
            <p className="mt-2 text-xs leading-6 text-text-muted">
              پس از اتصال سایت و جمع‌آوری داده فروش فصلی، پیشنهادهای واقعی اینجا
              نمایش داده می‌شوند.
            </p>
          </div>
        ) : (
          cards.map((card) => {
            const style = PRIORITY_STYLE[card.priority] || PRIORITY_STYLE.medium;
            return (
              <article
                key={card.id}
                className={`rounded-2xl border ${style.border} bg-bg-panel-alt p-4 sm:p-5`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-text-primary">
                    {card.title}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${style.bg} ${style.text}`}
                  >
                    {style.label}
                  </span>
                </div>
                <div className="space-y-2 text-sm leading-7 text-text-secondary">
                  <p>{card.analysis}</p>
                  <p>{card.stockStatus}</p>
                  <p>{card.action}</p>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
