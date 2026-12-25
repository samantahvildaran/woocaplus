"use client";

import { useEffect, useState } from "react";
import { History } from "lucide-react";
import { THEME_COLORS } from "@/constants/themeColors";
import { SkeletonTable } from "@/components/ui/Skeleton";
import { clubApi } from "@/lib/club-api";

type AlertRow = {
  occasion: string;
  predicted: string;
  actual: string;
  accuracy: string;
  adminAction: "executed" | "ignored";
};

export default function SeasonalAlertHistory() {
  const [rows, setRows] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const fetchHistory = (clubApi as any).seasonalAlertHistory;
        const res =
          typeof fetchHistory === "function"
            ? await fetchHistory().catch(() => null)
            : null;
        if (cancelled) return;
        const list = Array.isArray(res?.items)
          ? res.items
          : Array.isArray(res)
            ? res
            : [];
        setRows(list);
      } catch {
        if (!cancelled) setRows([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-4 sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <History size={18} style={{ color: THEME_COLORS.brand800 }} />
        <div>
          <h2 className="text-sm font-bold text-text-primary">
            تاریخچه هشدارها
          </h2>
          <p className="mt-0.5 text-xs text-text-muted">
            برای ارزیابی دقت AI و بهبود مدل در دوره بعد
          </p>
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={4} cols={5} />
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-border-base bg-bg-panel px-5 py-10 text-center">
          <p className="text-sm font-semibold text-text-primary">
            تاریخچه‌ای ثبت نشده است
          </p>
          <p className="mt-2 text-xs leading-6 text-text-muted">
            پس از اجرای هشدارهای فصلی واقعی، نتایج اینجا نمایش داده می‌شود.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border-base">
          <table className="min-w-full text-right text-sm">
            <thead className="bg-bg-panel text-[12px] text-text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">مناسبت</th>
                <th className="px-4 py-3 font-medium">پیش‌بینی AI</th>
                <th className="px-4 py-3 font-medium">فروش واقعی</th>
                <th className="px-4 py-3 font-medium">دقت پیش‌بینی</th>
                <th className="px-4 py-3 font-medium">اقدام ادمین</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.occasion}
                  className="border-t border-border-base bg-bg-panel-alt"
                >
                  <td className="px-4 py-3 font-medium text-text-primary">
                    {row.occasion}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {row.predicted}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{row.actual}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    {row.accuracy}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        row.adminAction === "executed"
                          ? "bg-success/10 text-success"
                          : "bg-text-muted/10 text-text-muted"
                      }`}
                    >
                      {row.adminAction === "executed"
                        ? "اجرا شد"
                        : "نادیده گرفته شد"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
