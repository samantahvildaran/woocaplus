"use client";
import Button from "@/components/ui/Button";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useUsdtRate } from "@/hooks/useUsdtRate";
import {
  Bot,
  Play,
  Send,
  MessageCircle,
  TrendingUp,
  Users,
  MessageSquare,
  Megaphone,
  Phone,
  Calendar,
  ShoppingBag,
  CheckCircle2,
  Sparkles,
  ChevronLeft,
  RefreshCw,
  DollarSign,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { THEME_COLORS } from "@/constants/themeColors";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import { auth } from "@/lib/auth";
import { normalizePersianError } from "@/lib/woocaplus-api";
import { SkeletonList } from "@/components/ui/Skeleton";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

interface SuggestionCustomer {
  id: string;
  name: string;
  phone: string;
  lastPurchaseDate: string;
  totalPurchases: number;
  lastPurchaseAmount: number;
}

interface Suggestion {
  title: string;
  description: string;
  stats: {
    totalCustomers: number;
    smsCost: number;
    adsCost: number;
    conversionRate: number;
  };
  customers: SuggestionCustomer[];
  rawSuggestion: string;
}

interface DailyResponse {
  suggestions: Suggestion[];
  usdRate: number;
  generatedAt: string;
}

const toFa = (n: number) => n.toLocaleString("fa-IR");
const formatCurrency = (amount: number) => {
  if (amount >= 1_000_000_000) return `${toFa(Math.round(amount / 1_000_000_000))} میلیارد`;
  if (amount >= 1_000_000) return `${toFa(Math.round(amount / 1_000_000))} میلیون`;
  if (amount >= 1_000) return `${toFa(Math.round(amount / 1_000))} هزار`;
  return toFa(amount);
};

function HotspotDot({ size = "md" }: { size?: "sm" | "md" }) {
  const cls = size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3";
  return (
    <span className={`relative flex ${cls}`}>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" style={{ backgroundColor: THEME_COLORS.success }} />
      <span className={`relative inline-flex ${cls} rounded-full`} style={{ backgroundColor: THEME_COLORS.success }} />
    </span>
  );
}

function SuggestionCard({
  s,
  index,
  expanded,
  onToggle,
}: {
  s: Suggestion;
  index: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [all, setAll] = useState(false);

  const handleAll = (checked: boolean) => {
    setAll(checked);
    setSelected(checked ? s.customers.map((c) => c.id) : []);
  };
  const handleOne = (id: string, checked: boolean) =>
    setSelected((prev) => (checked ? [...prev, id] : prev.filter((x) => x !== id)));

  const colors = [THEME_COLORS.brand800, THEME_COLORS.warn, THEME_COLORS.info];
  const color = colors[index % colors.length];

  return (
    <div className="rounded-2xl border border-border-base bg-bg-panel shadow-sm overflow-hidden">
      {/* Header — always visible */}
      <Button onClick={onToggle} variant="secondary" size="lg" hideIcon className="flex w-full items-center gap-4 px-6 py-4">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
          style={{ backgroundColor: color }}
        >
          {index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-text-primary">{s.title}</p>
          <p className="text-xs text-text-muted line-clamp-1">{s.description}</p>
        </div>
        <div className="hidden sm:flex items-center gap-4 text-xs text-text-muted shrink-0">
          <span>{toFa(s.stats?.totalCustomers ?? 0)} مشتری</span>
          <span>نرخ تبدیل: {toFa(s.stats?.conversionRate ?? 0)}٪</span>
        </div>
        {expanded ? <ChevronUp size={16} className="shrink-0 text-text-muted" /> : <ChevronDown size={16} className="shrink-0 text-text-muted" />}
      </Button>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-border-base">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
            {[
              { label: "مشتریان هدف", value: `${toFa(s.stats?.totalCustomers ?? 0)} نفر`, icon: Users, c: THEME_COLORS.brand800 },
              { label: "هزینه پیامک", value: `${formatCurrency(s.stats?.smsCost ?? 0)} ت`, icon: MessageSquare, c: THEME_COLORS.info },
              { label: "بودجه تبلیغات", value: `${formatCurrency(s.stats?.adsCost ?? 0)} ت`, icon: Megaphone, c: THEME_COLORS.warn },
              { label: "نرخ تبدیل", value: `${toFa(s.stats?.conversionRate ?? 0)}٪`, icon: TrendingUp, c: THEME_COLORS.success },
            ].map(({ label, value, icon: Icon, c }) => (
              <div key={label} className="rounded-xl border border-border-base bg-bg-panel-alt p-3">
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg" style={{ backgroundColor: `${c}15` }}>
                  <Icon size={15} style={{ color: c }} />
                </div>
                <p className="text-[11px] text-text-muted">{label}</p>
                <p className="mt-0.5 text-base font-bold text-text-primary">{value}</p>
              </div>
            ))}
          </div>

          {/* Action plan */}
          {s.rawSuggestion && (
            <div className="mx-5 mb-4 rounded-xl border border-border-base bg-bg-page px-4 py-3">
              <p className="text-xs font-semibold text-text-secondary mb-1">اقدام پیشنهادی:</p>
              <p className="text-xs leading-relaxed text-text-muted">{s.rawSuggestion}</p>
            </div>
          )}

          {/* Action buttons */}
          <div className="mx-5 mb-5 grid grid-cols-3 gap-2">
            <Button href="/campaigns/new-campaigns-ai" variant="pending" size="sm" icon={Play} fullWidth>
              اجرای کمپین
            </Button>
            <Button href="/messages" variant="progress" size="sm" icon={Send} fullWidth>
              ارسال پیامک سریع
            </Button>
            <Button href="/ai" variant="primary" size="sm" icon={MessageCircle} fullWidth>
              گفتگو با AI
            </Button>
          </div>

          {/* Customers table */}
          {s.customers.length > 0 && (
            <div className="border-t border-border-base">
              <div className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-2">
                  <Users size={15} style={{ color: color }} />
                  <span className="text-sm font-semibold text-text-primary">مشتریان هدف</span>
                  <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ backgroundColor: `${color}15`, color }}>
                    {toFa(s.customers.length)} نفر
                  </span>
                </div>
                <CustomCheckbox label="انتخاب همه" checked={all} onChange={handleAll} />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-y border-border-base bg-bg-page/60">
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-text-muted">انتخاب</th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-text-muted">نام</th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-text-muted">تماس</th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-text-muted">آخرین خرید</th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-text-muted">سفارشات</th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-text-muted">کل خرید</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.customers.map((c, i) => (
                      <tr key={c.id} className="border-b border-border-base transition-colors hover:bg-bg-panel-alt"
                        style={selected.includes(c.id) ? { backgroundColor: `${color}06` } : undefined}>
                        <td className="px-4 py-2.5">
                          <CustomCheckbox label="" checked={selected.includes(c.id)} onChange={(v) => handleOne(c.id, v)} />
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                              style={{ backgroundColor: `${color}15`, color }}>{toFa(i + 1)}</div>
                            <span className="text-sm font-medium text-text-primary">{c.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5 text-sm text-text-secondary">
                            <Phone size={12} className="text-text-muted" />
                            <span dir="ltr">{c.phone || "—"}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5 text-sm text-text-secondary">
                            <Calendar size={12} className="text-text-muted" />
                            <span>{c.lastPurchaseDate}</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5 text-sm text-text-secondary">
                            <ShoppingBag size={12} className="text-text-muted" />
                            <span>{toFa(c.totalPurchases)} سفارش</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="text-sm font-medium text-text-primary">{formatCurrency(c.lastPurchaseAmount)} ت</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={15} style={{ color: THEME_COLORS.success }} />
                  <span className="text-sm text-text-secondary">
                    <span className="font-bold" style={{ color }}>{toFa(selected.length)}</span> انتخاب شده
                  </span>
                </div>
                <Button type="button" disabled title="ارسال به مشتریان انتخاب‌شده هنوز در دسترس نیست." variant="secondary" hideIcon className="flex items-center gap-2 px-4 py-2">
                  <Send size={14} />
                  <span>ارسال به مشتریان انتخاب‌شده در دسترس نیست</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AIAssistantPage() {
  const [data, setData] = useState<DailyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number>(0);

  // نرخ لحظه‌ای USDTIRT (تتر به تومان) از نوبیتکس
  const { rate: liveUsdtRate } = useUsdtRate(60000);

  const fetchSuggestion = useCallback(async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const token = auth.getAccessToken();
      const res = await fetch(`${API_URL}/ai/daily-suggestion`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any).message || `خطا ${res.status}`);
      }
      const d: DailyResponse = await res.json();
      setData(d);
      setExpandedIndex(0);
    } catch (e: any) {
      setError(normalizePersianError(e, "خطا در دریافت راهکار"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchSuggestion(); }, [fetchSuggestion]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: `${THEME_COLORS.brand800}15` }}>
              <Bot size={22} style={{ color: THEME_COLORS.brand800 }} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text-primary">دستیار هوش مصنوعی فروش</h1>
              <p className="text-sm text-text-muted">راهکارهای روزانه هوشمند بر اساس داده‌های واقعی</p>
            </div>
          </div>
          {data && (
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-xl border border-border-base bg-bg-panel px-3 py-2 sm:flex">
                <DollarSign size={13} className="text-emerald-500" />
                <span className="text-xs font-bold text-text-primary">{toFa(liveUsdtRate ?? data.usdRate)} تومان</span>
                <span className="text-[10px] text-text-muted">نرخ تتر (USDTIRT)</span>
              </div>
              <Button onClick={() => fetchSuggestion(true)} disabled={refreshing} variant="primary" size="sm" hideIcon className="flex items-center gap-2 px-3 py-2">
                <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
                <span>راهکار جدید</span>
              </Button>
            </div>
          )}
        </div>
        <hr className="mt-3 border-border-base" />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { href: "/ai", icon: MessageCircle, label: "گفتگو با دستیار", sub: "چت هوشمند AI", c: THEME_COLORS.brand800 },
          { href: "/campaigns/new-campaigns-ai", icon: Megaphone, label: "کمپین با AI", sub: "ایجاد کمپین هوشمند", c: THEME_COLORS.warn },
          { href: "/messages", icon: Send, label: "ارسال پیامک", sub: "پیامک سریع", c: THEME_COLORS.info },
        ].map(({ href, icon: Icon, label, sub, c }) => (
          <Link key={href} href={href}
            className="flex items-center gap-3 rounded-2xl border border-border-base bg-bg-panel p-4 transition-all hover:border-brand hover:shadow-md">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: `${c}15` }}>
              <Icon size={20} style={{ color: c }} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-text-primary">{label}</p>
              <p className="text-xs text-text-muted">{sub}</p>
            </div>
            <ChevronLeft size={15} className="text-text-muted" />
          </Link>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <SkeletonList rows={3} />
      )}

      {/* Error */}
      {!loading && error && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50/50 py-14 dark:border-red-900/30 dark:bg-red-900/10">
          <AlertCircle size={30} className="text-danger" />
          <p className="text-sm text-text-secondary">{error}</p>
          <Button onClick={() => fetchSuggestion()} variant="primary" hideIcon className="px-4 py-2">تلاش مجدد</Button>
        </div>
      )}

      {/* Suggestions */}
      {!loading && data && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles size={17} style={{ color: THEME_COLORS.brand800 }} />
            <h2 className="text-[15px] font-semibold text-text-primary">راهکارهای امروز</h2>
            <HotspotDot />
            <span className="text-xs text-text-muted mr-auto">
              {new Date(data.generatedAt).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>

          {data.suggestions.map((s, i) => (
            <SuggestionCard
              key={i}
              s={s}
              index={i}
              expanded={expandedIndex === i}
              onToggle={() => setExpandedIndex(expandedIndex === i ? -1 : i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
