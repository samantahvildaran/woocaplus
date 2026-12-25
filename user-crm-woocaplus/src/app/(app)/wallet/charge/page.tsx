"use client";
import Button from "@/components/ui/Button";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { X, Plus, Minus } from "lucide-react";
import { auth } from "@/lib/auth";

const toFa = (n: number) => n.toLocaleString("fa-IR");
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

export default function WalletQuickChargePage() {
  const [balance, setBalance] = useState<number>(0);
  const [amount, setAmount] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const presets = useMemo(() => [150000, 80000, 50000], []);
  const step = 10000;

  useEffect(() => {
    const fetchBalance = async () => {
      const token = auth.getAccessToken();
      if (!token) return;
      const res = await fetch(`${API}/wallet/balance`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setBalance(typeof data === "number" ? data : data.balance || 0);
      }
    };
    fetchBalance();
  }, []);

  const handleCharge = async () => {
    if (!amount || submitting) return;
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const token = auth.getAccessToken();
      if (!token) throw new Error("لطفا وارد شوید");

      const res = await fetch(`${API}/wallet/charge`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ amount, description: "شارژ کیف پول" }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        const msg = Array.isArray(err?.message)
          ? err.message[0]
          : err?.message || "خطا در شارژ کیف پول";
        throw new Error(msg);
      }

      const data = await res.json();
      setBalance(
        typeof data?.balance === "number" ? data.balance : balance + amount,
      );
      setAmount(0);
      setSuccess("شارژ با موفقیت انجام شد");
    } catch (e: any) {
      setError(e?.message || "خطا در شارژ");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--color-bg-page)] text-[var(--color-text-primary)]">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-[var(--color-border-base)] bg-[var(--color-bg-panel-hard)] overflow-hidden">
          <header className="flex items-center justify-between px-5 py-4">
            <Link
              href="/wallet"
              aria-label="بستن"
              className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--color-border-base)] bg-[var(--color-bg-page)] hover:bg-[var(--color-bg-gold-soft)] transition"
            >
              <X className="h-5 w-5 text-[var(--color-text-muted)]" />
            </Link>
            <p className="text-sm font-black">پرداخت آنلاین</p>
            <div className="h-10 w-10" />
          </header>

          <div className="px-5 pb-5">
            {error && (
              <div className="mb-4 rounded-xl border border-[var(--color-danger)]/25 bg-[var(--color-danger)]/10 p-3 text-right text-xs text-[var(--color-danger)]">
                {error}
              </div>
            )}
            {success && (
              <div className="mb-4 rounded-xl border border-[var(--color-success)]/25 bg-[var(--color-success)]/10 p-3 text-right text-xs text-[var(--color-success)]">
                {success}
              </div>
            )}

            <div className="flex items-center justify-between text-xs font-bold text-[var(--color-text-muted)]">
              <p>موجودی فعلی</p>
              <p>{toFa(balance)} تومان</p>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setAmount(p);
                    setError("");
                    setSuccess("");
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-medium border transition ${
                    amount === p
                      ? "border-[var(--color-gold)]/40 bg-[var(--color-bg-gold-soft)] text-[var(--color-text-primary)]"
                      : "border-[var(--color-border-base)] bg-[var(--color-bg-page)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-gold-soft)]"
                  }`}
                >
                  {toFa(p)} تومان
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-center justify-between gap-4">
              <Button
                type="button"
                onClick={() => setAmount(Math.max(0, amount - step))}
                aria-label="کم کردن مبلغ"
                variant="secondary"
                size="icon"
                icon={Minus}
                className="h-11 w-11 rounded-2xl border-[var(--color-border-base)] bg-[var(--color-bg-page)] text-[var(--color-text-muted)] hover:bg-[var(--color-bg-gold-soft)]"
              />

              <div className="flex-1 text-center">
                {amount === 0 ? (
                  <p className="text-sm font-bold text-[var(--color-text-muted)]">
                    مبالغ دیگر
                  </p>
                ) : (
                  <p className="text-base font-semibold text-[var(--color-text-primary)]">
                    {toFa(amount)} تومان
                  </p>
                )}
              </div>

              <Button
                type="button"
                onClick={() => setAmount(amount + step)}
                aria-label="اضافه کردن مبلغ"
                variant="secondary"
                size="icon"
                icon={Plus}
                className="h-11 w-11 rounded-2xl border-[var(--color-border-base)] bg-[var(--color-bg-page)] text-[var(--color-text-muted)] hover:bg-[var(--color-bg-gold-soft)]"
              />
            </div>

            <Button
              type="button"
              disabled={!amount || submitting}
              onClick={handleCharge}
              className={`mt-6 h-12 w-full rounded-2xl text-sm font-black transition ${
                amount && !submitting
                  ? "bg-[var(--color-gold)] text-[var(--color-text-inverse)] hover:shadow-xl hover:shadow-[var(--color-gold)]/25"
                  : "bg-[var(--color-bg-page)] text-[var(--color-text-muted)] border border-[var(--color-border-base)] cursor-not-allowed"
              }`}
              variant="secondary"
              hideIcon
            >
              {submitting ? "در حال پردازش..." : "شارژ حساب"}
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
