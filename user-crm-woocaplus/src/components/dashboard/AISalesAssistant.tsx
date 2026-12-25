// components/dashboard/AISalesAssistant.tsx
"use client";

import { useEffect, useState } from "react";
import { Eye, Play, Send, ChevronLeft } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import Button from "@/components/ui/Button";
import { SkeletonList } from "@/components/ui/Skeleton";
import { THEME_COLORS } from "@/constants/themeColors";
import { auth } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

interface DashboardSuggestion {
  title: string;
  description: string;
  stats: { totalCustomers: number; conversionRate: number };
}

interface DailySuggestionsResponse {
  suggestions: DashboardSuggestion[];
  usdRate: number;
  generatedAt: string;
}

interface AISalesAssistantProps {
  className?: string;
}

function HotspotIcon({ size = "md" }: { size?: "sm" | "md" }) {
  const cls = size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3";
  return (
    <span className={`relative flex ${cls}`}>
      <span
        className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
        style={{ backgroundColor: THEME_COLORS.success }}
      />
      <span
        className={`relative inline-flex ${cls} rounded-full`}
        style={{ backgroundColor: THEME_COLORS.success }}
      />
    </span>
  );
}

// کش محلی — یکبار در روز تولید می‌شه
let _cache: { data: DailySuggestionsResponse; date: string } | null = null;

export default function AISalesAssistant({ className }: AISalesAssistantProps) {
  const [data, setData] = useState<DailySuggestionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const today = new Date().toDateString();
    if (_cache && _cache.date === today) {
      setData(_cache.data);
      setLoading(false);
      return;
    }

    const token = auth.getAccessToken();
    if (!token) { setLoading(false); setError(true); return; }

    fetch(`${API_URL}/ai/daily-suggestion`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then((d: DailySuggestionsResponse) => {
        _cache = { data: d, date: today };
        setData(d);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className={`flex flex-col rounded-2xl border border-border-base bg-bg-panel-alt p-5 ${className || ""}`}>
      <div className="mb-4 flex items-center justify-between flex-shrink-0">
        <h2 className="text-lg font-bold text-text-primary">دستیار هوش مصنوعی فروش</h2>
        <Link
          href="/assistant"
          className="flex items-center gap-1 text-xs font-medium transition-colors hover:opacity-80"
          style={{ color: THEME_COLORS.brand800 }}
        >
          <span>مشاهده بیشتر</span>
          <ChevronLeft size={13} />
        </Link>
      </div>

      <div className="flex flex-1 gap-4">
        <div className="hidden w-[20%] flex-shrink-0 items-center justify-center md:flex">
          <Image
            src="/vector/ai-vector.jpg"
            alt="AI Sales Assistant"
            width={250}
            height={250}
          />
        </div>

        <div className="flex w-full flex-col md:w-[80%]">
          <div className="mb-3 flex items-center gap-2">
            <HotspotIcon />
            <h3 className="text-sm font-bold text-text-primary">
              راهکارهای امروز دستیار فروش
            </h3>
          </div>

          {/* Loading */}
          {loading && (
            <SkeletonList rows={3} className="rounded-xl border border-border-panel bg-bg-header-alt p-4" />
          )}

          {/* Error */}
          {!loading && error && (
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border-panel bg-bg-header-alt p-6">
              <p className="text-xs text-text-muted">خطا در دریافت راهکار</p>
              <Link
                href="/assistant"
                className="text-xs font-medium"
                style={{ color: THEME_COLORS.brand800 }}
              >
                مشاهده در صفحه دستیار
              </Link>
            </div>
          )}

          {/* Suggestions list */}
          {!loading && data && (
            <div className="space-y-2">
              {data.suggestions.slice(0, 3).map((s, idx) => (
                <div
                  key={idx}
                  className="group flex flex-col gap-2 rounded-xl border border-border-panel bg-bg-header-alt p-4 transition-all hover:bg-bg-brand-soft/30"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold"
                      style={{
                        borderColor: `${THEME_COLORS.success}50`,
                        backgroundColor: `${THEME_COLORS.success}15`,
                        color: THEME_COLORS.success,
                      }}
                    >
                      {idx + 1}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="text-sm font-semibold text-text-primary">
                        {s.title}
                      </span>
                      <p className="text-xs leading-relaxed text-text-muted line-clamp-2">
                        {s.description}
                      </p>
                      <div className="flex gap-3 text-[10px] text-text-muted">
                        <span>
                          {s.stats.totalCustomers.toLocaleString("fa-IR")} مشتری هدف
                        </span>
                        <span>
                          نرخ تبدیل: {s.stats.conversionRate.toLocaleString("fa-IR")}٪
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Action buttons + see more */}
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Button href="/assistant" variant="primary" size="sm" icon={Eye} fullWidth>
                  مشاهده جزئیات
                </Button>
                <Button href="/campaigns/new-campaigns-ai" variant="pending" size="sm" icon={Play} fullWidth>
                  اجرای کمپین
                </Button>
                <Button href="/messages" variant="progress" size="sm" icon={Send} fullWidth>
                  ارسال پیامک سریع
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
