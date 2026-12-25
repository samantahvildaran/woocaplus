"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { SkeletonPage } from "@/components/ui/Skeleton";
import {
  ArrowLeft,
  ReceiptText,
  CheckCircle2,
  Clock3,
  XCircle,
} from "lucide-react";
import { auth } from "@/lib/auth";

type Transaction = {
  id: string;
  type: string;
  amount: number;
  description: string;
  createdAt: string;
};

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

const statusUi = (type: string) => {
  switch (type) {
    case "charge":
      return {
        Icon: CheckCircle2,
        label: "موفق",
        cls: "text-success bg-success/10 border-success/30",
      };
    case "withdraw":
      return {
        Icon: Clock3,
        label: "انجام شده",
        cls: "text-warn bg-warn/10 border-warn/30",
      };
    default:
      return {
        Icon: XCircle,
        label: "نامشخص",
        cls: "text-danger bg-danger/10 border-danger/30",
      };
  }
};

export default function TransactionDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [tx, setTx] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTx = async () => {
      try {
        const token = auth.getAccessToken();
        if (!token) return;
        // استفاده از endpoint تراکنش‌ها و فیلتر با id
        const res = await fetch(`${API}/wallet/transactions?limit=50`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          const found = (data.data || []).find((t: any) => t.id === id);
          setTx(found || null);
        }
      } catch (error) {
        console.error("خطا در دریافت تراکنش:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTx();
  }, [id]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[var(--color-bg-page)] p-4 sm:p-6" dir="rtl">
        <SkeletonPage showTable={false} showKpis={false} />
      </main>
    );
  }

  if (!tx) {
    return (
      <main className="min-h-screen bg-[var(--color-bg-page)] text-[var(--color-text-primary)]">
        <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[var(--color-border-base)] bg-[var(--color-bg-panel-hard)] p-6">
            <p className="text-sm font-black">تراکنش پیدا نشد</p>
            <Link
              href="/wallet"
              className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-[var(--color-bg-page)] px-4 py-2 text-sm font-bold border border-[var(--color-border-base)] hover:bg-[var(--color-bg-gold-soft)] transition"
            >
              <ArrowLeft className="h-4 w-4" />
              بازگشت به کیف پول
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const st = statusUi(tx.type);
  const signed = tx.type === "charge" ? "+" : "-";
  const amountColor = tx.type === "charge" ? "text-success" : "text-danger";

  return (
    <main className="min-h-screen bg-[var(--color-bg-page)] text-[var(--color-text-primary)]">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--color-bg-panel-hard)] border border-[var(--color-border-base)]">
              <ReceiptText className="h-5 w-5 text-[var(--color-gold)]" />
            </div>
            <div>
              <p className="text-lg font-black leading-tight">جزئیات تراکنش</p>
            </div>
          </div>
          <Link
            href="/wallet"
            className="flex items-center gap-2 rounded-2xl bg-[var(--color-bg-panel-hard)] px-4 py-2 text-sm font-bold border border-[var(--color-border-base)] hover:bg-[var(--color-bg-gold-soft)] transition"
          >
            <ArrowLeft className="h-4 w-4" />
            کیف پول
          </Link>
        </div>

        <section className="rounded-3xl border border-[var(--color-border-base)] bg-[var(--color-bg-panel-hard)] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[var(--color-text-muted)]">
                نوع عملیات
              </p>
              <p className="text-base font-black mt-1">
                {tx.type === "charge"
                  ? "شارژ کیف پول"
                  : tx.type === "withdraw"
                    ? "برداشت وجه"
                    : tx.description}
              </p>
              <p className="text-xs font-bold text-[var(--color-text-muted)] mt-1">
                {tx.description || ""}
              </p>
            </div>
            <div
              className={`flex items-center gap-2 rounded-2xl border px-3 py-2 ${st.cls}`}
            >
              <st.Icon className="h-4 w-4" />
              <span className="text-xs font-black">{st.label}</span>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-[var(--color-border-base)] bg-[var(--color-bg-page)] px-4 py-3">
            <p className="text-xs font-bold text-[var(--color-text-muted)]">
              مبلغ
            </p>
            <p className={`text-xl font-black mt-1 ${amountColor}`}>
              {signed}
              {Math.abs(tx.amount).toLocaleString("fa-IR")} تومان
            </p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[var(--color-border-base)] bg-[var(--color-bg-page)] px-4 py-3">
              <p className="text-xs font-bold text-[var(--color-text-muted)]">
                تاریخ
              </p>
              <p className="text-sm font-black mt-1">
                {new Date(tx.createdAt).toLocaleDateString("fa-IR")}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--color-border-base)] bg-[var(--color-bg-page)] px-4 py-3">
              <p className="text-xs font-bold text-[var(--color-text-muted)]">
                ساعت
              </p>
              <p className="text-sm font-black mt-1">
                {new Date(tx.createdAt).toLocaleTimeString("fa-IR")}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--color-border-base)] bg-[var(--color-bg-page)] px-4 py-3 sm:col-span-2">
              <p className="text-xs font-bold text-[var(--color-text-muted)]">
                شناسه تراکنش
              </p>
              <p className="text-sm font-black mt-1">{tx.id}</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
