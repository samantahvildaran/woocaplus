"use client";
import Button from "@/components/ui/Button";

import { useEffect, useMemo, useState } from "react";
import jalaali from "jalaali-js";
import PageHeader from "@/components/ui/PageHeader";
import CustomDropdown from "@/components/ui/CustomDropdown";
import InputField from "@/components/ui/InputField";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import ValidationError from "@/components/ui/ValidationError";
import MetricsCircle from "@/components/ui/MetricsCircle";
import JalaliDatePicker from "@/components/ui/JalaliDatePicker";
import { SkeletonKpiRow, SkeletonTable } from "@/components/ui/Skeleton";
import CustomerKPIs from "@/components/dashboard/CustomerKPIs";
import { isValidDateRange } from "@/components/ui/form-state";
import type { CustomerKPI } from "@/lib/woocaplus-api";
import { clubApi } from "@/lib/club-api";
import { THEME_COLORS } from "@/constants/themeColors";
import Link from "next/link";
import {
  BarChart3,
  Users,
  Wifi,
  GitBranch,
  ShoppingCart,
  Cake,
  Megaphone,
  ArrowUpDown,
  CalendarRange,
  Download,
  Printer,
} from "lucide-react";

type TabId =
  | "sales"
  | "loyalty"
  | "online"
  | "cross"
  | "abandoned"
  | "birthday"
  | "campaigns";

const TABS: { id: TabId; label: string; icon: any }[] = [
  { id: "sales", label: "فروش کالا/دسته", icon: BarChart3 },
  { id: "loyalty", label: "وفاداری", icon: Users },
  { id: "online", label: "آنلاین", icon: Wifi },
  { id: "cross", label: "کراس‌سل", icon: GitBranch },
  { id: "abandoned", label: "سبد رهاشده", icon: ShoppingCart },
  { id: "birthday", label: "تولد", icon: Cake },
  { id: "campaigns", label: "کمپین", icon: Megaphone },
];

const toFa = (n: number) =>
  Number(n || 0).toLocaleString("fa-IR", { maximumFractionDigits: 2 });
const pct = (n: number) => `${toFa(Math.round((n || 0) * 1000) / 10)}٪`;

function toJalaliStr(date: Date) {
  const j = jalaali.toJalaali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
  );
  return `${j.jy}-${String(j.jm).padStart(2, "0")}-${String(j.jd).padStart(2, "0")}`;
}

/** JalaliDatePicker value `YYYY-MM-DD` → Gregorian ISO for APIs */
function jalaliStrToIso(jalaliStr: string, endOfDay = false) {
  const [jy, jm, jd] = jalaliStr.split("-").map(Number);
  if (!jy || !jm || !jd) return new Date().toISOString();
  const g = jalaali.toGregorian(jy, jm, jd);
  const d = new Date(
    g.gy,
    g.gm - 1,
    g.gd,
    endOfDay ? 23 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 999 : 0,
  );
  return d.toISOString();
}

function daysAgoJalali(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toJalaliStr(d);
}

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const csv = `\uFEFF${rows.map((row) => row.map(escape).join(",")).join("\r\n")}`;
  const href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(href);
}

function Card({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border-base bg-bg-panel-alt p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-text-primary">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function Table({
  headers,
  rows,
}: {
  headers: string[];
  rows: (string | number | null | undefined)[][];
}) {
  if (!rows.length) {
    return (
      <p className="text-sm text-text-muted">داده‌ای برای نمایش نیست.</p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-sm">
        <thead>
          <tr className="border-b border-border-base text-right text-text-muted">
            {headers.map((h) => (
              <th key={h} className="py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border-base/50">
              {r.map((c, j) => (
                <td key={j} className="py-2 text-text-primary">
                  {c ?? "بدون داده"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SalesReportsGeneratePage() {
  const [tab, setTab] = useState<TabId>("sales");
  const [from, setFrom] = useState(() => daysAgoJalali(30));
  const [to, setTo] = useState(() => toJalaliStr(new Date()));
  const [sortBy, setSortBy] = useState<"qty" | "amount">("qty");
  const [membersOnly, setMembersOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  const [settings, setSettings] = useState<{
    rankingPeriodDays: number | null;
    churnDays: number;
  } | null>(null);
  const [rankingDraft, setRankingDraft] = useState("lifetime");
  const [churnDraft, setChurnDraft] = useState("90");

  const range = useMemo(
    () => ({
      from: jalaliStrToIso(from, false),
      to: jalaliStrToIso(to, true),
    }),
    [from, to],
  );
  const isValidRange = isValidDateRange(from, to);

  useEffect(() => {
    clubApi
      .getSettings()
      .then((s) => {
        setSettings(s);
        setRankingDraft(
          s.rankingPeriodDays == null ? "lifetime" : String(s.rankingPeriodDays),
        );
        setChurnDraft(String(s.churnDays || 90));
      })
      .catch(() => {});
  }, []);

  const load = async () => {
    if (!isValidRange) {
      setData(null);
      setError("تاریخ پایان باید بعد از تاریخ شروع باشد.");
      return;
    }
    try {
      setLoading(true);
      setError(null);
      let result: any = null;
      if (tab === "sales") {
        const [products, categories, heatmap] = await Promise.all([
          clubApi.salesProducts({ ...range, sortBy, limit: 50 }),
          clubApi.salesCategories({ ...range, sortBy }),
          clubApi.heatmap({ ...range, membersOnly }),
        ]);
        result = { products, categories, heatmap };
      } else if (tab === "loyalty") {
        result = await clubApi.loyaltyBundle({
          ...range,
          rollingDays: 90,
        });
      } else if (tab === "online") {
        result = await clubApi.online(range);
      } else if (tab === "cross") {
        result = await clubApi.crossSell({ minSupport: 3 });
      } else if (tab === "abandoned") {
        result = await clubApi.abandonedCarts(range);
      } else if (tab === "birthday") {
        result = await clubApi.birthdays(7);
      } else if (tab === "campaigns") {
        // فقط لیست — اثربخشی on-demand از صفحه گزارش
        const campaigns = await clubApi.listCampaigns();
        result = {
          campaigns: (campaigns as any[]).slice(0, 30).map((c) => ({
            campaign: c,
            stats: c.stats || null,
          })),
        };
      }
      setData(result);
    } catch (e: any) {
      setError(e.message || "خطا در دریافت گزارش");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const saveSettings = async () => {
    try {
      const rankingPeriodDays =
        rankingDraft === "lifetime" ? null : Math.floor(Number(rankingDraft));
      const churnDays = Math.floor(Number(churnDraft));
      const s = await clubApi.updateSettings({ rankingPeriodDays, churnDays });
      setSettings(s);
    } catch (e: any) {
      setError(e.message || "ذخیره تنظیمات ناموفق");
    }
  };

  const createBirthdayCampaign = async (member: any) => {
    const start = new Date(member.nextBirthday);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    await clubApi.createCampaign({
      title: `پیشنهاد تولد — ${member.firstName || ""} ${member.lastName || ""}`.trim(),
      type: "birthday",
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      description: `پیشنهاد ویژه تولد برای ${member.phone || member.email || member.id}`,
      status: "draft",
    });
    setError("کمپین تولد ساخته شد. از تب کمپین پیگیری کنید.");
  };

  const exportSalesCsv = () => {
    if (tab !== "sales" || !data) return;
    const rows: Array<Array<string | number>> = [
      ["گزارش فروش", "از", from, "تا", to, "مرتب‌سازی", sortBy === "amount" ? "مبلغ فروش" : "تعداد فروش"],
      [],
      ["کالا", "تعداد", "مبلغ", "میانگین هر واحد", "میانگین روز تا فروش"],
      ...(data.products?.items || []).map((r: any) => [
        r.productName || "—", Number(r.qty || 0), Number(r.amount || 0),
        r.averageUnitValue == null ? "—" : Number(r.averageUnitValue),
        r.avgDaysToSale == null ? "—" : Number(r.avgDaysToSale),
      ]),
      [],
      ["دسته", "تعداد", "مبلغ", "سفارش‌ها", "خرید بعدی (روز)"],
      ...(data.categories?.items || []).map((r: any) => [
        r.categoryName || "بدون دسته", Number(r.qty || 0), Number(r.amount || 0),
        Number(r.orderCount || 0), r.repurchaseDays ?? "—",
      ]),
    ];
    downloadCsv(`sales-report-${from}-${to}.csv`, rows);
  };

  return (
    <main className="min-h-screen space-y-4 p-4 sm:p-6">
      <PageHeader
        title="گزارش‌گیری باشگاه"
        subtitle="گزارش‌های فروش، وفاداری، رفتار و کمپین بر اساس داده واقعی سینک‌شده"
        actions={
          <div className="w-56">
            <CustomDropdown
              label=""
              placeholder="نوع گزارش"
              value={tab}
              onChange={(v) => setTab(v as TabId)}
              options={TABS.map((t) => ({
                value: t.id,
                label: t.label,
                icon: t.icon,
              }))}
            />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border-base bg-bg-panel-alt p-4 sm:grid-cols-2 lg:grid-cols-4">
        <JalaliDatePicker
          label="از تاریخ"
          value={from}
          onChange={setFrom}
          placeholder="انتخاب تاریخ شروع"
        />
        <JalaliDatePicker
          label="تا تاریخ"
          value={to}
          onChange={setTo}
          placeholder="انتخاب تاریخ پایان"
        />
        {!isValidRange && (
          <p className="sm:col-span-2 text-sm text-danger" role="alert">
            تاریخ پایان باید بعد از تاریخ شروع باشد.
          </p>
        )}
        {tab === "sales" && (
          <>
            <CustomDropdown
              label="مرتب‌سازی"
              value={sortBy}
              onChange={(v) => setSortBy(v as "qty" | "amount")}
              options={[
                { value: "qty", label: "تعداد فروش", icon: ArrowUpDown },
                { value: "amount", label: "مبلغ فروش", icon: ArrowUpDown },
              ]}
            />
            <div className="flex items-end pb-1">
              <CustomCheckbox
                checked={membersOnly}
                onChange={setMembersOnly}
                label="فقط اعضای باشگاه (الگوی خرید)"
              />
            </div>
          </>
        )}
        <div className="flex items-end sm:col-span-2 lg:col-span-1">
          <Button type="button" onClick={load} disabled={!isValidRange} variant="primary" hideIcon className="w-full px-4 py-2.5">
            بروزرسانی گزارش
          </Button>
        </div>
        {tab === "sales" && (
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
            <Button type="button" onClick={exportSalesCsv} disabled={!data || loading} variant="secondary" hideIcon className="flex-1 px-3 py-2.5" aria-label="دریافت فایل CSV گزارش فروش">
              <Download size={16} /> CSV
            </Button>
            <Button type="button" onClick={() => window.print()} disabled={!data || loading} variant="secondary" hideIcon className="flex-1 px-3 py-2.5" aria-label="چاپ یا ذخیره PDF گزارش فروش">
              <Printer size={16} /> چاپ/PDF
            </Button>
          </div>
        )}
      </div>

      {tab === "loyalty" && (
        <Card title="تنظیمات رتبه‌بندی و ریزش">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <CustomDropdown
              label="دوره ارزش طول عمر مشتری"
              value={rankingDraft}
              onChange={setRankingDraft}
              options={[
                { value: "lifetime", label: "مادام‌العمر", icon: CalendarRange },
                { value: "30", label: "۳۰ روز", icon: CalendarRange },
                { value: "90", label: "۹۰ روز", icon: CalendarRange },
                { value: "180", label: "۱۸۰ روز", icon: CalendarRange },
                { value: "365", label: "۳۶۵ روز", icon: CalendarRange },
              ]}
            />
            <InputField
              label="آستانه ریزش (روز)"
              type="number"
              value={churnDraft}
              onChange={(e) => setChurnDraft(e.target.value)}
            />
            <div className="flex items-end">
              <Button type="button" onClick={saveSettings} variant="primary" hideIcon className="w-full px-3 py-2.5">
                ذخیره تنظیمات
              </Button>
            </div>
          </div>
          {settings && (
            <p className="mt-3 text-xs text-text-muted">
              فعلی:{" "}
              {settings.rankingPeriodDays == null
                ? "مادام‌العمر"
                : `${toFa(settings.rankingPeriodDays)} روز`}{" "}
              / ریزش {toFa(settings.churnDays)} روز
            </p>
          )}
        </Card>
      )}

      <ValidationError
        show={!!error}
        message={error || ""}
        type="error"
        position="inline"
        onClose={() => setError(null)}
      />

      {loading ? (
        <div className="space-y-4">
          <SkeletonKpiRow count={4} />
          <SkeletonTable rows={8} cols={5} withToolbar />
        </div>
      ) : (
        <div className="space-y-4">
          {tab === "sales" && data && (
            <>
              <Card title="۵۰ کالای برتر">
                <Table
                  headers={[
                    "کالا",
                    "تعداد",
                    "مبلغ",
                    "میانگین هر واحد",
                    "میانگین روز تا فروش",
                  ]}
                  rows={(data.products?.items || []).map((r: any) => [
                    r.productName,
                    toFa(r.qty),
                    toFa(r.amount),
                    r.averageUnitValue != null
                      ? toFa(Number(r.averageUnitValue))
                      : "—",
                    r.avgDaysToSale != null
                      ? toFa(Number(r.avgDaysToSale))
                      : "—",
                  ])}
                />
              </Card>
              <Card title="فروش بر اساس دسته + مدت خرید بعدی">
                <Table
                  headers={["دسته", "تعداد", "مبلغ", "سفارش‌ها", "خرید بعدی (روز)"]}
                  rows={(data.categories?.items || []).map((r: any) => [
                    r.categoryName,
                    toFa(r.qty),
                    toFa(r.amount),
                    toFa(r.orderCount),
                    r.repurchaseDays ?? "—",
                  ])}
                />
              </Card>
              <Card title="الگوی خرید دسته × روز/ساعت (تهران)">
                <Table
                  headers={["دسته", "روز", "ساعت", "تعداد", "مبلغ"]}
                  rows={(data.heatmap?.items || []).slice(0, 40).map((r: any) => [
                    r.categoryName,
                    r.dayLabel,
                    toFa(r.hour),
                    toFa(r.qty),
                    toFa(r.amount),
                  ])}
                />
              </Card>
            </>
          )}

          {tab === "loyalty" && data && (
            <>
              <CustomerKPIs
                loading={false}
                kpis={
                  [
                    {
                      title: "نرخ بازگشت غلتان",
                      value: pct(data.retention?.rolling?.rate),
                      delta: "+0",
                      ok: true,
                      note: `${toFa(data.retention?.rolling?.activeMembers)} از ${toFa(data.retention?.rolling?.totalMembers)} عضو`,
                    },
                    {
                      title: "تبدیل عضو به خریدار",
                      value: pct(data.conversion?.rate),
                      delta: "+0",
                      ok: true,
                      note: `${toFa(data.conversion?.buyers)} از ${toFa(data.conversion?.newMembers)} عضو جدید`,
                    },
                    {
                      title: "درآمد اعضای باشگاه",
                      value: `${toFa(data.revenue?.memberRevenue)} تومان`,
                      delta: "+0",
                      ok: true,
                      note: `سهم ${pct(data.revenue?.memberShare)}`,
                    },
                    {
                      title: "درآمد غیرعضو",
                      value: `${toFa(data.revenue?.nonMemberRevenue)} تومان`,
                      delta: "+0",
                      ok: true,
                    },
                  ] as CustomerKPI[]
                }
              />

              <div className="grid gap-4 md:grid-cols-2">
                <MetricsCircle
                  title="نرخ بازگشت"
                  valueText={pct(data.retention?.rolling?.rate)}
                  percent={Math.round((data.retention?.rolling?.rate || 0) * 100)}
                  color={THEME_COLORS.brand800}
                />
                <MetricsCircle
                  title="نرخ تبدیل"
                  valueText={pct(data.conversion?.rate)}
                  percent={Math.round((data.conversion?.rate || 0) * 100)}
                  color={THEME_COLORS.gold500}
                />
              </div>

              <Card title="نرخ بازگشت گروهی (بر اساس ماه عضویت)">
                <Table
                  headers={[
                    "ماه عضویت",
                    "تعداد عضو",
                    "بازگشت ماه بعد",
                    "نرخ ماه بعد",
                    "بازگشت سه ماه بعد",
                    "نرخ سه ماه بعد",
                  ]}
                  rows={(data.retention?.cohorts || []).map((c: any) => [
                    c.cohort,
                    toFa(c.cohortSize),
                    toFa(c.retainedM1),
                    pct(c.rateM1),
                    toFa(c.retainedM3),
                    pct(c.rateM3),
                  ])}
                />
              </Card>

              <div className="grid gap-4 lg:grid-cols-3">
                <Card title="برتر — امتیاز">
                  <Table
                    headers={["نام", "امتیاز"]}
                    rows={(data.topPoints?.items || []).map((r: any) => [
                      `${r.firstName || ""} ${r.lastName || ""}`.trim() || r.phone,
                      toFa(r.totalPoints),
                    ])}
                  />
                </Card>
                <Card title="برتر — مبلغ">
                  <Table
                    headers={["نام", "مبلغ"]}
                    rows={(data.topSpent?.items || []).map((r: any) => [
                      `${r.firstName || ""} ${r.lastName || ""}`.trim() || r.phone,
                      toFa(r.totalSpent),
                    ])}
                  />
                </Card>
                <Card title="برتر — سفارش">
                  <Table
                    headers={["نام", "سفارش"]}
                    rows={(data.topOrders?.items || []).map((r: any) => [
                      `${r.firstName || ""} ${r.lastName || ""}`.trim() || r.phone,
                      toFa(r.orderCount),
                    ])}
                  />
                </Card>
              </div>

              <Card title="تفکیک سطوح">
                <Table
                  headers={["سطح", "اعضا", "درصد", "مبلغ خرید"]}
                  rows={(data.tiers?.items || []).map((r: any) => [
                    r.tier,
                    toFa(r.members),
                    pct(r.percent),
                    toFa(r.spent),
                  ])}
                />
              </Card>

              <Card
                title={`ارزش طول عمر مشتری (دوره: ${
                  data.clv?.periodDays == null
                    ? "مادام‌العمر"
                    : `${toFa(data.clv.periodDays)} روز`
                })`}
              >
                <Table
                  headers={["مشتری", "CLV", "سفارش", "سطح"]}
                  rows={(data.clv?.items || []).map((r: any) => [
                    `${r.firstName || ""} ${r.lastName || ""}`.trim() || r.phone,
                    toFa(r.clv),
                    toFa(r.orderCount),
                    r.loyaltyTier || "—",
                  ])}
                />
              </Card>

              <Card title="در معرض ریزش">
                <Table
                  headers={["مشتری", "آخرین خرید", "روز گذشته", "سطح"]}
                  rows={(data.churn?.items || []).map((r: any) => [
                    `${r.firstName || ""} ${r.lastName || ""}`.trim() || r.phone,
                    r.lastOrderAt
                      ? new Date(r.lastOrderAt).toLocaleDateString("fa-IR")
                      : "—",
                    r.daysSinceOrder ?? "—",
                    r.loyaltyTier || "—",
                  ])}
                />
              </Card>

              <Card
                title={`مشتریان ویژه — ${data.vip?.vipTier || "سطح تعریف نشده"}`}
              >
                <p className="mb-3 text-sm text-text-muted">
                  تعداد فعلی: {toFa(data.vip?.currentCount || 0)}
                </p>
                <Table
                  headers={["ماه", "خریداران VIP", "مبلغ VIP"]}
                  rows={(data.vip?.monthly || []).map((r: any) => [
                    r.month,
                    toFa(r.vipBuyers),
                    toFa(r.vipSpend),
                  ])}
                />
              </Card>
            </>
          )}

          {tab === "online" && data && (
            <>
              <CustomerKPIs
                loading={false}
                kpis={[
                  {
                    title: "جلسات",
                    value: toFa(data.summary?.sessions),
                    delta: "+0",
                    ok: true,
                  },
                  {
                    title: "بازدیدکننده یکتا",
                    value: toFa(data.summary?.visitors),
                    delta: "+0",
                    ok: true,
                  },
                  {
                    title: "میانگین مدت (ثانیه)",
                    value: toFa(data.summary?.avgDurationSeconds),
                    delta: "+0",
                    ok: true,
                  },
                  {
                    title: "جلسات عضو",
                    value: toFa(data.summary?.memberSessions),
                    delta: "+0",
                    ok: true,
                  },
                ]}
              />
              <Card title="بر اساس روز هفته">
                <Table
                  headers={["روز هفته", "جلسات", "مدت (ثانیه)"]}
                  rows={(data.byDow || []).map((r: any) => [
                    ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"][
                      Number(r.dow)
                    ] || toFa(r.dow),
                    toFa(r.sessions),
                    toFa(r.duration),
                  ])}
                />
              </Card>
              <Card title="بر اساس ساعت روز">
                <Table
                  headers={["ساعت", "جلسات", "مدت (ثانیه)"]}
                  rows={(data.byHour || []).map((r: any) => [
                    toFa(r.hour),
                    toFa(r.sessions),
                    toFa(r.duration),
                  ])}
                />
              </Card>
            </>
          )}

          {tab === "cross" && data && (
            <Card title="کراس‌سل (حداقل ۳ هم‌خرید)">
              <Table
                headers={["کالای ۱", "کالای ۲", "تعداد سفارش مشترک"]}
                rows={(data.items || []).map((r: any) => [
                  r.name1 || r.p1,
                  r.name2 || r.p2,
                  toFa(r.support),
                ])}
              />
            </Card>
          )}

          {tab === "abandoned" && data && (
            <>
              <Card title="خلاصه سبد رهاشده">
                <p className="text-sm text-text-muted">
                  کل {toFa(data.summary?.total)} — باز {toFa(data.summary?.open)} —
                  ارزش باز {toFa(data.summary?.openValue)} تومان
                </p>
              </Card>
              <Card title="لیست">
                <Table
                  headers={["منبع", "مبلغ", "اقلام", "تاریخ", "عضو؟"]}
                  rows={(data.items || []).map((r: any) => [
                    r.source,
                    toFa(r.cartTotal),
                    toFa(r.itemCount),
                    new Date(r.abandonedAt).toLocaleDateString("fa-IR"),
                    r.isMember ? "بله" : "خیر",
                  ])}
                />
              </Card>
            </>
          )}

          {tab === "birthday" && (
            <Card
              title="تولد ۷ روز آینده"
              action={
                <Link
                  href="/sales-marketing/quick-broadcast"
                  className="text-xs font-semibold"
                  style={{ color: THEME_COLORS.brand800 }}
                >
                  ارسال پیامک سریع
                </Link>
              }
            >
              <Table
                headers={["نام", "تلفن", "تولد بعدی", "سطح", "عملیات"]}
                rows={(Array.isArray(data) ? data : []).map((r: any) => [
                  `${r.firstName || ""} ${r.lastName || ""}`.trim() || "—",
                  r.phone || "—",
                  new Date(r.nextBirthday).toLocaleDateString("fa-IR"),
                  r.loyaltyTier || "—",
                  "ساخت کمپین",
                ])}
              />
              <div className="mt-3 space-y-2">
                {(Array.isArray(data) ? data : []).map((r: any) => (
                  <Button key={r.id} type="button" onClick={() => createBirthdayCampaign(r)} variant="secondary" size="sm" hideIcon className="ml-2 px-3 py-1">
                    کمپین برای {r.firstName || r.phone}
                  </Button>
                ))}
              </div>
            </Card>
          )}

          {tab === "campaigns" && data && (
            <Card title="اثربخشی کمپین‌ها">
              <Table
                headers={[
                  "عنوان",
                  "بازه",
                  "سفارش",
                  "درآمد",
                  "اعضای جدید",
                  "نرخ تبدیل",
                ]}
                rows={(data.campaigns || []).map((x: any) => [
                  x.campaign?.title,
                  `${new Date(x.campaign?.startAt).toLocaleDateString("fa-IR")} — ${new Date(x.campaign?.endAt).toLocaleDateString("fa-IR")}`,
                  toFa(x.stats?.orderCount),
                  toFa(x.stats?.revenue),
                  toFa(x.stats?.newMembers),
                  pct(x.stats?.conversionRate),
                ])}
              />
            </Card>
          )}
        </div>
      )}
    </main>
  );
}
