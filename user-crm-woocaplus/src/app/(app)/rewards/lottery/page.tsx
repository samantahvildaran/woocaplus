"use client";
import Button from "@/components/ui/Button";

import { useEffect, useMemo, useState } from "react";
import { Dice6, Plus, X, Trophy, Users, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import PageHeader from "@/components/ui/PageHeader";
import { initialPrizes } from "@/data/rewardsPrizesData";
import { initialLotteries, type Lottery } from "@/data/lotteryData";
import { THEME_COLORS } from "@/constants/themeColors";
import { woocaplusApi, type Customer } from "@/lib/woocaplus-api";

const toFa = (n: number) => n.toLocaleString("fa-IR");

function nextId() {
  return Math.random().toString(36).slice(2, 10);
}

function securePickWinners(participants: Customer[], prizesCount: number) {
  const pool = [...participants];
  const winners: { name: string; phone: string; prizeIndex: number }[] = [];
  const count = Math.min(Math.max(1, prizesCount), pool.length);
  for (let i = 0; i < count; i++) {
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    const index = bytes[0] % pool.length;
    const customer: any = pool.splice(index, 1)[0];
    winners.push({ name: String(customer.name || customer.fullName || "مشتری"), phone: String(customer.phone || customer.mobile || ""), prizeIndex: i + 1 });
  }
  return winners;
}

export default function RewardsLotteryPage() {
  const [lotteries, setLotteries] = useState<Lottery[]>(initialLotteries);
  const [open, setOpen] = useState(false);

  const [participantsCount, setParticipantsCount] = useState<number>(10);
  const [prizesCount, setPrizesCount] = useState<number>(3);
  const [isRunning, setIsRunning] = useState(false);
  useEffect(() => {
    const token = localStorage.getItem("accessToken") || "";
    fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/lotteries`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.ok ? r.json() : []).then((rows) => { if (Array.isArray(rows)) setLotteries(rows.map((d: any) => ({ id: d.id, createdAt: new Date(d.createdAt).toLocaleDateString("fa-IR"), participantsCount: d.participants?.length || 0, prizesCount: d.winners?.length || 0, winners: d.winners || [], auditHash: d.auditHash }))); }).catch(() => undefined);
  }, []);

  const prizesSummary = useMemo(() => {
    const prizes = initialPrizes;
    if (prizes.length === 0) return "هیچ جایزه‌ای تعریف نشده است.";
    return `${toFa(prizes.length)} جایزه تعریف شده`;
  }, []);

  const runLottery = async () => {
    setIsRunning(true);
    try {
      const customerResponse = await woocaplusApi.getCustomers(1, Math.max(200, participantsCount));
      const eligible = (Array.isArray(customerResponse?.data) ? customerResponse.data : []).slice(0, participantsCount);
      if (eligible.length < 1) throw new Error("مشتری واجد شرایطی برای قرعه‌کشی یافت نشد.");
      const token = localStorage.getItem("accessToken") || "";
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/lotteries`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ participants: eligible.map((c: any) => ({ id: c.id, name: c.name || c.fullName, phone: c.phone || c.mobile })), prizesCount, prizes: initialPrizes.map((p: any) => ({ id: p.id, type: p.type, title: p.title, value: p.value })) }) });
      if (!response.ok) throw new Error("ثبت قرعه‌کشی در سرور انجام نشد");
      const draw: any = await response.json();
      const winners = draw.winners || securePickWinners(eligible, prizesCount);

      const createdAt = new Date().toLocaleDateString("fa-IR");
      const l: Lottery = {
        id: draw.id || nextId(),
        createdAt,
        participantsCount,
        prizesCount,
        winners,
        auditHash: draw.auditHash,
      };

      setLotteries((prev) => [l, ...prev]);
      setOpen(false);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-page p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex items-center justify-between gap-4">
          <PageHeader title="قرعه‌کشی" subtitle={prizesSummary} />

          <Button
            onClick={() => setOpen(true)}
            variant="primary"
            icon={Plus}
            className="px-4 py-2.5"
          >
            ایجاد قرعه کشی
          </Button>
        </div>

        {/* List prizes (simple view) */}
        <div className="rounded-2xl border border-border-base bg-bg-panel p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-text-primary">
            <Trophy size={18} className={`text-[${THEME_COLORS.brand800}]`} />
            لیست جوایز
          </h2>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {initialPrizes.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-border-base bg-bg-page p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-text-primary">
                    حداقل امتیاز: {toFa(p.minPoints)}
                  </div>
                  <span
                    className={`rounded-full bg-[${THEME_COLORS.brand800}]/10 px-3 py-1 text-xs font-medium text-[${THEME_COLORS.brand800}]`}
                  >
                    {p.type === "cash"
                      ? "نقدی"
                      : p.type === "product"
                        ? "کالا"
                        : "تخفیف"}
                  </span>
                </div>
                <div className="mt-2 text-xs text-text-muted">
                  تعداد: {toFa(p.winnersCount)} نفر، پایان: {p.endAt}
                </div>
              </div>
            ))}
            {initialPrizes.length === 0 && (
              <div className="text-sm text-text-muted">
                جایزه‌ای ثبت نشده است.
              </div>
            )}
          </div>
        </div>

        {/* Lotteries list */}
        <div className="rounded-2xl border border-border-base bg-bg-panel p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-text-primary">
            <Users size={18} className={`text-[${THEME_COLORS.brand800}]`} />
            لیست قرعه کشی‌ها
          </h2>

          <div className="space-y-3">
            {lotteries.map((l) => (
              <div
                key={l.id}
                className="rounded-2xl border border-border-base bg-bg-page p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm font-bold text-text-primary">
                    تاریخ: {l.createdAt}
                  </div>
                  <div className="text-xs text-text-muted">
                    نفرات: {toFa(l.participantsCount)}، جوایز:{" "}
                    {toFa(l.prizesCount)}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
                  {l.winners.map((w, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-border-base bg-bg-panel p-3 text-sm"
                    >
                      <div className="font-medium text-text-primary">
                        {w.name} (جایزه {toFa(w.prizeIndex)})
                      </div>
                      <div className="mt-1 text-xs text-text-muted">
                        {w.phone}
                      </div>
                    </div>
                  ))}
                </div>
                {(l as any).auditHash && <div className="mt-3 break-all rounded-lg bg-bg-panel px-3 py-2 text-[10px] text-text-muted">کد حسابرسی: {(l as any).auditHash}</div>}
              </div>
            ))}

            {lotteries.length === 0 && (
              <div className="rounded-2xl border border-border-base bg-bg-page p-6 text-center text-sm text-text-muted">
                هنوز قرعه کشی انجام نشده است.
              </div>
            )}
          </div>
        </div>

        {/* Modal */}
        {open && (
          <>
            <div
              className="fixed inset-0 z-40 backdrop-blur-sm"
              style={{ backgroundColor: THEME_COLORS.overlayBg }}
              onClick={() => setOpen(false)}
            />
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="w-full max-w-xl rounded-2xl border border-border-base bg-bg-panel p-5 shadow-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-text-primary">
                    ایجاد قرعه کشی
                  </h3>
                  <Button onClick={() => setOpen(false)} variant="secondary" hideIcon className="p-2">
                    <X size={18} />
                  </Button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs text-text-muted">
                      تعداد نفرات
                    </label>
                    <input
                      type="number"
                      value={participantsCount}
                      onChange={(e) =>
                        setParticipantsCount(Number(e.target.value))
                      }
                      className={`h-11 w-full rounded-2xl border border-border-base bg-bg-page px-4 text-sm text-text-primary outline-none focus:border-[${THEME_COLORS.brand800}] focus:ring-4 focus:ring-[${THEME_COLORS.brand800}]/10`}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-xs text-text-muted">
                      تعداد جوایز
                    </label>
                    <input
                      type="number"
                      value={prizesCount}
                      onChange={(e) => setPrizesCount(Number(e.target.value))}
                      className={`h-11 w-full rounded-2xl border border-border-base bg-bg-page px-4 text-sm text-text-primary outline-none focus:border-[${THEME_COLORS.brand800}] focus:ring-4 focus:ring-[${THEME_COLORS.brand800}]/10`}
                    />
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-end gap-2">
                  <Button
                    onClick={runLottery}
                    disabled={
                      isRunning || participantsCount < 1 || prizesCount < 1
                    }
                    variant="primary"
                    icon={isRunning ? Loader2 : Dice6}
                    loading={isRunning}
                    className="px-4 py-2.5"
                  >
                    قرعه کشی
                  </Button>
                  <Button
                    onClick={() => setOpen(false)}
                    variant="secondary"
                    hideIcon
                    className="px-4 py-2.5"
                  >
                    انصراف
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
