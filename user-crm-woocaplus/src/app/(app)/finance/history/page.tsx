"use client";

import { useCallback, useEffect, useState, type ComponentType } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Search,
} from "lucide-react";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import CustomDropdown, {
  type DropdownOption,
} from "@/components/ui/CustomDropdown";
import JalaliDatePicker from "@/components/ui/JalaliDatePicker";
import { parseJalaliDateTime, isoToJalaliDateTime } from "@/lib/campaign-utils";
import { auth } from "@/lib/auth";

type LedgerRow = {
  id: string;
  amount: number | string;
  type:
    | "charge"
    | "withdraw"
    | "purchase"
    | "refund"
    | "reward"
    | "coupon"
    | "order";
  status: "completed" | "pending" | "failed";
  description?: string;
  transactionId?: string;
  trackingCode?: string;
  referenceType?: string;
  referenceId?: string;
  createdAt: string;
  affectsBalance?: boolean;
};

type Result = {
  data: LedgerRow[];
  meta: {
    page: number;
    limit?: number;
    totalPages: number;
    total: number;
  };
  summary: {
    incoming: number;
    outgoing: number;
    currentBalance: number;
    transactionCount: number;
    reconciliationDifference: number;
  };
};

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

const typeOptions: DropdownOption[] = [
  { value: "all", label: "همه تراکنش‌ها" },
  { value: "charge", label: "شارژ" },
  { value: "withdraw", label: "برداشت" },
  { value: "purchase", label: "خرید" },
  { value: "refund", label: "بازگشت وجه" },
  { value: "reward", label: "پاداش" },
  { value: "coupon", label: "کوپن" },
  { value: "order", label: "سفارش" },
];

const statusOptions: DropdownOption[] = [
  { value: "all", label: "همه وضعیت‌ها" },
  { value: "completed", label: "موفق" },
  { value: "pending", label: "در انتظار" },
  { value: "failed", label: "ناموفق" },
];

const money = (value: number | string) =>
  Number(value || 0).toLocaleString("fa-IR");

const transactionTypeLabels: Record<LedgerRow["type"], string> = {
  charge: "شارژ",
  withdraw: "برداشت",
  purchase: "خرید",
  refund: "بازگشت وجه",
  reward: "پاداش",
  coupon: "کوپن",
  order: "سفارش",
};

const referenceTypeLabels: Record<string, string> = {
  order: "سفارش",
  campaign: "کمپین",
};

const getTransactionTypeLabel = (type: LedgerRow["type"]) =>
  transactionTypeLabels[type] || type;

const getReferenceTypeLabel = (type?: string) =>
  (type && referenceTypeLabels[type]) || type || "مرجع";

const getStatusLabel = (status: LedgerRow["status"]) => {
  if (status === "completed") return "موفق";
  if (status === "pending") return "در انتظار";
  return "ناموفق";
};

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    const chunk = bytes.subarray(offset, offset + 0x8000);
    for (let index = 0; index < chunk.length; index += 1) {
      binary += String.fromCharCode(chunk[index]);
    }
  }
  return btoa(binary);
}

const summaryCards: Array<{
  label: string;
  value: (summary: Result["summary"] | undefined) => number;
  Icon: ComponentType<{ size?: number; className?: string }>;
  color: string;
}> = [
  {
    label: "کل دریافتی",
    value: (summary) => summary?.incoming || 0,
    Icon: ArrowDownCircle,
    color: "text-emerald-600",
  },
  {
    label: "کل پرداختی",
    value: (summary) => summary?.outgoing || 0,
    Icon: ArrowUpCircle,
    color: "text-rose-600",
  },
  {
    label: "موجودی فعلی",
    value: (summary) => summary?.currentBalance || 0,
    Icon: RefreshCw,
    color: "text-brand",
  },
  {
    label: "تعداد تراکنش",
    value: (summary) => summary?.transactionCount || 0,
    Icon: FileSpreadsheet,
    color: "text-text-primary",
  },
];

export default function FinanceHistoryPage() {
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [orderId, setOrderId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const load = useCallback(async () => {
    const token = auth.getAccessToken();

    if (!token) {
      setError("برای مشاهده سوابق مالی وارد شوید.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });

    if (type !== "all") params.set("type", type);
    if (status !== "all") params.set("status", status);
    if (search.trim()) params.set("search", search.trim());
    if (orderId.trim()) params.set("orderId", orderId.trim());

    const start = parseJalaliDateTime(startDate);
    const end = parseJalaliDateTime(endDate);

    if (start) params.set("startDate", start.toISOString());
    if (end) params.set("endDate", end.toISOString());

    try {
      const response = await fetch(
        `${API}/wallet/transactions?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        },
      );

      const body = await response.json().catch(() => null);

      if (!response.ok) {
        const userMessage =
          body?.error?.userMessage ||
          body?.message ||
          "دریافت سوابق مالی با خطا روبه‌رو شد.";

        throw new Error(userMessage);
      }

      setResult(body as Result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خطای نامشخص");
    } finally {
      setLoading(false);
    }
  }, [page, type, status, search, orderId, startDate, endDate]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [type, status, search, orderId, startDate, endDate]);

  const exportCsv = () => {
    if (!result) return;

    const rows = result.data.map((row) => [
      isoToJalaliDateTime(row.createdAt),
      row.description || "—",
      getTransactionTypeLabel(row.type),
      getStatusLabel(row.status),
      row.transactionId || row.trackingCode || "—",
      String(row.amount),
    ]);

    const csv = [
      ["تاریخ", "شرح", "نوع", "وضعیت", "شماره پیگیری", "مبلغ (تومان)"],
      ...rows,
    ]
      .map((line) =>
        line.map((value) => `"${value.replaceAll('"', '""')}"`).join(","),
      )
      .join("\n");

    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "finance-history.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = async () => {
    if (!result) return;

    try {
      const jsPDF = (await import("jspdf")).default;
      const autoTable = (await import("jspdf-autotable")).default;

      const fontResponse = await fetch("/fonts/Vazirmatn-Regular.ttf");
      if (!fontResponse.ok) throw new Error("فونت PDF در دسترس نیست.");

      const font = bytesToBase64(
        new Uint8Array(await fontResponse.arrayBuffer()),
      );

      const doc = new jsPDF({
        orientation: "landscape",
        unit: "pt",
        format: "a4",
      });

      doc.addFileToVFS("Vazirmatn-Regular.ttf", font);
      doc.addFont("Vazirmatn-Regular.ttf", "Vazirmatn", "normal");
      doc.setFont("Vazirmatn");

      autoTable(doc, {
        head: [["تاریخ", "شرح", "نوع", "وضعیت", "شماره پیگیری", "مبلغ"]],
        body: result.data.map((row) => [
          isoToJalaliDateTime(row.createdAt),
          row.description || "—",
          getTransactionTypeLabel(row.type),
          getStatusLabel(row.status),
          row.transactionId || row.trackingCode || "—",
          money(row.amount),
        ]),
        styles: {
          font: "Vazirmatn",
          halign: "right",
          fontSize: 9,
        },
        headStyles: {
          halign: "right",
        },
      });

      doc.save("finance-history.pdf");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خطا در تولید PDF");
    }
  };

  const summary = result?.summary;

  return (
    <main dir="rtl" className="min-h-screen bg-bg-page p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="سوابق مالی"
          subtitle="تراکنش‌های واقعی کیف پول این حساب"
          actions={
            <>
              <Button
                onClick={exportPdf}
                disabled={!result || loading}
                variant="danger"
                icon={FileText}
              >
                خروجی PDF
              </Button>
              <Button
                onClick={exportCsv}
                disabled={!result || loading}
                variant="success"
                icon={FileSpreadsheet}
              >
                خروجی CSV
              </Button>
            </>
          }
        />

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map(({ label, value, Icon, color }) => (
            <div
              key={label}
              className="rounded-2xl border border-border-base bg-bg-panel p-4 shadow-sm"
            >
              <div className="flex items-center justify-between text-sm text-text-muted">
                <span>{label}</span>
                <Icon size={20} className={color} />
              </div>
              <p className={`mt-3 text-2xl font-bold ${color}`}>
                {money(value(summary))}
              </p>
              <span className="text-xs text-text-muted">
                {label === "تعداد تراکنش" ? "تراکنش" : "تومان"}
              </span>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-border-base bg-bg-panel p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <JalaliDatePicker
              value={startDate}
              onChange={setStartDate}
              placeholder="از تاریخ"
            />

            <JalaliDatePicker
              value={endDate}
              onChange={setEndDate}
              placeholder="تا تاریخ"
            />

            <CustomDropdown
              options={typeOptions}
              value={type}
              onChange={setType}
            />

            <CustomDropdown
              options={statusOptions}
              value={status}
              onChange={setStatus}
            />

            <label className="relative">
              <span className="sr-only">جست‌وجو</span>
              <Search
                size={16}
                className="absolute right-3 top-3 text-text-muted"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="شماره پیگیری یا شرح"
                className="h-11 w-full rounded-xl border border-border-base bg-bg-page pr-10 text-sm"
              />
            </label>

            <label>
              <span className="sr-only">شناسه سفارش</span>
              <input
                value={orderId}
                onChange={(event) => setOrderId(event.target.value)}
                placeholder="شناسه یا شماره سفارش"
                className="h-11 w-full rounded-xl border border-border-base bg-bg-page px-3 text-sm"
              />
            </label>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-border-base bg-bg-panel">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="border-b bg-bg-panel-alt text-right text-xs text-text-muted">
                  {["تاریخ", "شرح", "نوع", "وضعیت", "شماره پیگیری", "مبلغ"].map(
                    (head) => (
                      <th key={head} className="px-4 py-3">
                        {head}
                      </th>
                    ),
                  )}
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-10 text-center text-text-muted"
                    >
                      در حال دریافت تراکنش‌ها…
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-rose-600">
                      {error}
                    </td>
                  </tr>
                ) : result?.data.length ? (
                  result.data.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-border-row text-sm"
                    >
                      <td className="px-4 py-3">
                        {isoToJalaliDateTime(row.createdAt)}
                      </td>

                      <td className="px-4 py-3">
                        {row.description || "—"}
                        {row.referenceId ? (
                          <span className="mr-2 text-xs text-text-muted">
                            ({getReferenceTypeLabel(row.referenceType)}:{" "}
                            {row.referenceId})
                          </span>
                        ) : null}
                      </td>

                      <td className="px-4 py-3">
                        {getTransactionTypeLabel(row.type)}
                      </td>

                      <td className="px-4 py-3">
                        {getStatusLabel(row.status)}
                      </td>

                      <td className="px-4 py-3 font-mono text-xs">
                        {row.transactionId || row.trackingCode || "—"}
                      </td>

                      <td
                        className={`px-4 py-3 font-bold ${
                          Number(row.amount) >= 0
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {Number(row.amount) >= 0 ? "+" : ""}
                        {money(row.amount)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-10 text-center text-text-muted"
                    >
                      تراکنشی با این فیلترها وجود ندارد.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <footer className="flex flex-col gap-3 p-3 text-xs text-text-muted sm:flex-row sm:items-center sm:justify-between">
            <span>{result ? `${money(result.meta.total)} تراکنش` : ""}</span>

            <div className="flex items-center gap-2">
              <Button
                hideIcon
                variant="secondary"
                disabled={!result || result.meta.page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                قبلی
              </Button>

              <span className="min-w-max px-2 text-text-muted">
                {result
                  ? `صفحه ${money(result.meta.page)} از ${money(result.meta.totalPages)}`
                  : "صفحه ۰ از ۰"}
              </span>

              <Button
                hideIcon
                variant="secondary"
                disabled={!result || result.meta.page >= result.meta.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                بعدی
              </Button>
            </div>
          </footer>
        </section>

        {summary && summary.reconciliationDifference !== 0 ? (
          <p className="text-xs text-text-muted">
            اختلاف قابل حسابرسی بین مانده فعلی و خالص ردیف‌های ثبت‌شده:{" "}
            {money(summary.reconciliationDifference)} تومان. این مقدار می‌تواند
            مانده افتتاحیهٔ قبل از ثبت دفتر باشد.
          </p>
        ) : null}
      </div>
    </main>
  );
}
