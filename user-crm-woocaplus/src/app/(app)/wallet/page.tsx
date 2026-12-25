"use client";
import Button from "@/components/ui/Button";

import { useState, useEffect } from "react";
import Image from "next/image";
import {
  Wallet,
  CreditCard,
  TrendingUp,
  TrendingDown,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Pencil,
  Trash2,
} from "lucide-react";
import { QuickChargeInline } from "@/components/wallet/QuickChargeInline";
import { QuickWithdrawInline } from "@/components/wallet/QuickWithdrawInline";
import { auth } from "@/lib/auth";
import PageHeader from "@/components/ui/PageHeader";
import { SkeletonPage } from "@/components/ui/Skeleton";
import AddBankCardModal from "@/components/wallet/AddBankCardModal";
import EditBankCardModal from "@/components/wallet/EditBankCardModal";
import ConfirmModal from "@/components/ui/ConfirmModal";

type Transaction = {
  id: string;
  type: "charge" | "withdraw" | "purchase";
  amount: number;
  description: string;
  createdAt: string;
  bank?: string;
  transactionId?: string;
  trackingCode?: string;
};

export type BankCard = {
  id: string;
  bank: string;
  bankKey: string;
  cardNumber: string;
  accountNumber: string;
  sheba: string;
  mobile: string;
  nationalId: string;
  status: "pending" | "verified" | "rejected";
};

export const BANK_LOGOS: Record<string, string> = {
  mellat: "/banks/mellat-low.png",
  meli: "/banks/bank-meli.png",
  saderat: "/banks/bank-saderat.png",
  tejarat: "/banks/bank-tejarat.png",
  parsian: "/banks/bank-parsian.png",
  saman: "/banks/bank-saman.png",
  refah: "/banks/bank-refah.png",
  shahr: "/banks/bank-shahr.png",
  maskan: "/banks/bank-maskan.png",
  ayandeh: "/banks/bank-ayandeh.png",
  sina: "/banks/bank-sina.png",
  mehr: "/banks/Bank-Mehr-Iran.png",
  resalat: "/banks/bank-resalat.png",
};

export const BANK_NAMES: Record<string, string> = {
  mellat: "ملت",
  meli: "ملی",
  saderat: "صادرات",
  tejarat: "تجارت",
  parsian: "پارسیان",
  saman: "سامان",
  refah: "رفاه",
  shahr: "شهر",
  maskan: "مسکن",
  ayandeh: "آینده",
  sina: "سینا",
  mehr: "مهر ایران",
  resalat: "رسالت",
};

const toToman = (n: number) => Math.abs(n).toLocaleString("fa-IR");
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

function CardStatusBadge({ status }: { status: BankCard["status"] }) {
  if (status === "verified")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-success)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--color-success)]">
        <CheckCircle2 size={10} /> احراز شده
      </span>
    );
  if (status === "rejected")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-danger)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--color-danger)]">
        <XCircle size={10} /> رد شده
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-warn)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--color-warn)]">
      <Clock size={10} /> در انتظار احراز
    </span>
  );
}

const formatCardNumber = (v: string) =>
  (v || "").replace(/\D/g, "").replace(/(\d{4})(?=\d)/g, "$1 ");

export default function WalletPage() {
  const [balance, setBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [cards, setCards] = useState<BankCard[]>([]);
  const [showAddCard, setShowAddCard] = useState(false);
  const [editingCard, setEditingCard] = useState<BankCard | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BankCard | null>(null);
  const [deletingCard, setDeletingCard] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    loadData();
    loadCards();
  }, []);

  const loadData = async () => {
    try {
      const token = auth.getAccessToken();
      if (!token) return;

      const [balRes, txRes] = await Promise.all([
        fetch(`${API}/wallet/balance`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API}/wallet/transactions?limit=20`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (balRes.ok) {
        const data = await balRes.json();
        setBalance(typeof data === "number" ? data : data.balance || 0);
      }
      if (txRes.ok) {
        const data = await txRes.json();
        setTransactions(data.data || []);
      }
    } catch (error) {
      console.error("خطا در لود کیف پول:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadCards = async () => {
    try {
      const token = auth.getAccessToken();
      if (!token) return;

      const res = await fetch(`${API}/wallet/cards`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setCards(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("خطا در لود کارت‌های بانکی:", error);
    }
  };

  const handleCharge = async (amount: number) => {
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

    await loadData();
  };

  const handleWithdraw = async (amount: number, cardId: string) => {
    const token = auth.getAccessToken();
    if (!token) throw new Error("لطفا وارد شوید");

    const card = cards.find((c) => c.id === cardId);
    const res = await fetch(`${API}/wallet/withdraw`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount,
        description: "برداشت از کیف پول",
        bank: card ? BANK_NAMES[card.bankKey] || card.bank : undefined,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => null);
      const msg = Array.isArray(err?.message)
        ? err.message[0]
        : err?.message || "خطا در برداشت از کیف پول";
      throw new Error(msg);
    }

    await loadData();
  };

  const handleAddCard = (card: BankCard) => {
    setCards((prev) => [card, ...prev]);
    setSelectedCardId(card.id);
    setShowAddCard(false);
  };

  const handleUpdateCard = (card: BankCard) => {
    setCards((prev) => prev.map((c) => (c.id === card.id ? card : c)));
    setEditingCard(null);
  };

  const requestDeleteCard = (card: BankCard) => {
    setDeleteError("");
    setDeleteTarget(card);
  };

  const handleDeleteCard = async () => {
    if (!deleteTarget || deletingCard) return;

    const token = auth.getAccessToken();
    if (!token) {
      setDeleteError("برای حذف کارت باید دوباره وارد حساب شوید.");
      return;
    }

    setDeletingCard(true);
    setDeleteError("");
    try {
      const res = await fetch(`${API}/wallet/cards/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || "حذف کارت انجام نشد. دوباره تلاش کنید.");
      }

      const deletedId = deleteTarget.id;
      setCards((prev) => prev.filter((card) => card.id !== deletedId));
      setSelectedCardId((prev) => (prev === deletedId ? null : prev));
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "حذف کارت انجام نشد.");
    } finally {
      setDeletingCard(false);
    }
  };

  // فقط کارت‌های احراز‌شده قابل انتخاب برای برداشت هستند
  const verifiedCards = cards.filter((c) => c.status === "verified");
  const selectedCard = cards.find((c) => c.id === selectedCardId) || null;

  if (loading) {
    return (
      <main className="min-h-screen bg-[var(--color-bg-page)] p-4 sm:p-6" dir="rtl">
        <SkeletonPage showTable={false} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--color-bg-page)] p-4 sm:p-6" dir="rtl">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          title="کیف پول"
          subtitle="مدیریت موجودی، واریز و برداشت وجه"
        />

        {/* کارت موجودی */}
        <div className="mb-6 rounded-2xl border border-border-base bg-gradient-to-br from-brand/10 via-bg-panel to-bg-panel-hard p-6 shadow-lg">
          <div className="mb-4 flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand/10">
              <Wallet className="text-brand" size={24} />
            </div>
            <div>
              <div className="text-xs text-text-muted">موجودی کیف پول</div>
              <div className="mt-1 text-2xl font-semibold text-text-primary">
                {balance.toLocaleString("fa-IR")}
                <span className="mr-2 text-sm font-normal text-text-muted">تومان</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 border-t border-border-base pt-4">
            <div className="flex items-center gap-2 rounded-xl bg-bg-panel px-3 py-2">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-success/10">
                <TrendingUp className="text-success" size={16} />
              </div>
              <div className="text-xs">
                <div className="text-text-muted">مجموع واریزی</div>
                <div className="mt-0.5 font-semibold text-text-primary">
                  {transactions.filter((t) => t.type === "charge").reduce((s, t) => s + Number(t.amount), 0).toLocaleString("fa-IR")} تومان
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-bg-panel px-3 py-2">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-danger/10">
                <TrendingDown className="text-danger" size={16} />
              </div>
              <div className="text-xs">
                <div className="text-text-muted">مجموع برداشت</div>
                <div className="mt-0.5 font-semibold text-text-primary">
                  {transactions.filter((t) => t.type === "withdraw").reduce((s, t) => s + Number(t.amount), 0).toLocaleString("fa-IR")} تومان
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* واریز و برداشت */}
        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          {/* واریز وجه */}
          <section className="rounded-2xl border border-border-base bg-bg-panel-hard p-5 shadow-sm">
            <div className="mb-4 pb-3 border-b border-border-base">
              <h2 className="text-[15px] font-bold text-text-primary">واریز وجه</h2>
              <p className="mt-0.5 text-[12px] text-text-muted">افزایش موجودی کیف پول از طریق درگاه پرداخت</p>
            </div>

            <QuickChargeInline balance={balance} onSubmit={handleCharge} onClose={() => {}} />
          </section>

          {/* برداشت وجه */}
          <section className="rounded-2xl border border-border-base bg-bg-panel-hard p-5 shadow-sm">
            <div className="mb-4 pb-3 border-b border-border-base">
              <h2 className="text-[15px] font-bold text-text-primary">برداشت وجه</h2>
              <p className="mt-0.5 text-[12px] text-text-muted">انتقال موجودی به کارت بانکی احراز‌شده</p>
            </div>

            {/* لیست کارت‌ها (نمایش + انتخاب کارت مقصد برداشت) */}
            <div className="mb-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] font-semibold text-text-secondary">کارت‌های بانکی</span>
                <Button onClick={() => setShowAddCard(true)} variant="primary" size="sm" hideIcon className="flex items-center gap-1 px-3 py-1.5">
                  <Plus size={12} /> افزودن کارت
                </Button>
              </div>

              {cards.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-base p-4 text-center">
                  <CreditCard size={24} className="mx-auto mb-2 text-text-muted" />
                  <p className="text-[12px] text-text-muted">کارت بانکی ثبت نشده است</p>
                  <Button onClick={() => setShowAddCard(true)} variant="primary" hideIcon className="mt-2">
                    افزودن اولین کارت
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {cards.map((card) => {
                    const logo = BANK_LOGOS[card.bankKey];
                    const isSelectable = card.status === "verified";
                    const isSelected = isSelectable && selectedCardId === card.id;
                    return (
                      <div
                        key={card.id}
                        role={isSelectable ? "button" : undefined}
                        onClick={() => isSelectable && setSelectedCardId(card.id)}
                        className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                          isSelected
                            ? "border-brand bg-bg-brand-soft"
                            : isSelectable
                              ? "cursor-pointer border-success/30 bg-success/5 hover:border-brand/40"
                              : "border-border-base bg-bg-page opacity-70"
                        }`}
                      >
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border-base bg-white">
                          {logo ? (
                            <Image src={logo} alt={BANK_NAMES[card.bankKey] || card.bank} width={32} height={32} className="object-contain" unoptimized />
                          ) : (
                            <CreditCard size={18} className="text-text-muted" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[12px] font-bold text-text-primary">بانک {BANK_NAMES[card.bankKey] || card.bank}</span>
                            <CardStatusBadge status={card.status} />
                          </div>
                          <div className="mt-0.5 text-[11px] tracking-wider text-text-muted" dir="ltr">
                            {formatCardNumber(card.cardNumber)}
                          </div>
                        </div>
                        {isSelected && (
                          <div className="h-5 w-5 shrink-0 rounded-full border-2 border-brand bg-brand" />
                        )}
                        <Button onClick={(e) => { e.stopPropagation(); setEditingCard(card); }} title="ویرایش کارت" variant="primary" size="icon" hideIcon className="shrink-0 p-1.5">
                          <Pencil size={14} />
                        </Button>
                        <Button onClick={(e) => { e.stopPropagation(); requestDeleteCard(card); }} title="حذف کارت" aria-label="حذف کارت" variant="danger" size="icon" hideIcon className="shrink-0 p-1.5">
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {verifiedCards.length === 0 && cards.length > 0 && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-warn/30 bg-warn/5 p-3 text-[12px] text-warn">
                <AlertTriangle size={14} />
                <span>پس از احراز هویت کارت، امکان برداشت فعال می‌شود.</span>
              </div>
            )}

            <QuickWithdrawInline
              balance={balance}
              selectedCard={selectedCard}
              onSubmit={handleWithdraw}
            />
          </section>
        </div>

        {/* تاریخچه پرداخت‌ها */}
        <section className="rounded-2xl border border-border-base bg-bg-panel-hard p-5 shadow-sm">
          <div className="mb-4 pb-3 border-b border-border-base">
            <h2 className="text-[15px] font-bold text-text-primary">تاریخچه پرداخت‌ها</h2>
            <p className="mt-0.5 text-[12px] text-text-muted">سوابق کامل واریز و برداشت</p>
          </div>

          {transactions.length === 0 ? (
            <div className="py-8 text-center text-xs text-text-muted">
              هنوز تراکنشی ثبت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="border-b border-border-base bg-bg-page/60 text-text-primary">
                    <th className="px-3 py-3 text-center font-bold">تاریخ</th>
                    <th className="px-3 py-3 text-center font-bold">ساعت</th>
                    <th className="px-3 py-3 text-center font-bold">مبلغ (تومان)</th>
                    <th className="px-3 py-3 text-center font-bold hidden sm:table-cell">بانک</th>
                    <th className="px-3 py-3 text-center font-bold hidden md:table-cell">شماره تراکنش</th>
                    <th className="px-3 py-3 text-center font-bold hidden lg:table-cell">شماره پیگیری</th>
                    <th className="px-3 py-3 text-center font-bold">نوع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-base">
                  {transactions.map((tx) => {
                    const date = new Date(tx.createdAt);
                    const dateFa = date.toLocaleDateString("fa-IR");
                    const timeFa = date.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
                    return (
                      <tr key={tx.id} className="hover:bg-bg-page/50 transition-colors">
                        <td className="px-3 py-3 text-center font-medium text-text-primary">{dateFa}</td>
                        <td className="px-3 py-3 text-center text-text-muted">{timeFa}</td>
                        <td className={`px-3 py-3 text-center font-bold ${tx.type === "charge" ? "text-success" : "text-danger"}`}>
                          <span className="inline-flex items-center justify-center gap-0.5" dir="ltr">
                            <span>{tx.type === "charge" ? "+" : "-"}</span>
                            <span>{toToman(tx.amount)}</span>
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center text-text-muted hidden sm:table-cell">
                          {tx.bank || "—"}
                        </td>
                        <td className="px-3 py-3 text-center text-text-muted hidden md:table-cell" dir="ltr">
                          {tx.transactionId || "—"}
                        </td>
                        <td className="px-3 py-3 text-center text-text-muted hidden lg:table-cell" dir="ltr">
                          {tx.trackingCode || "—"}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className={`inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${tx.type === "charge" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}>
                            {tx.type === "charge" ? "واریز" : tx.type === "withdraw" ? "برداشت" : "خرید"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <AddBankCardModal
        isOpen={showAddCard}
        onClose={() => setShowAddCard(false)}
        onAdd={handleAddCard}
      />

      <EditBankCardModal
        card={editingCard}
        onClose={() => setEditingCard(null)}
        onUpdated={handleUpdateCard}
      />

      <ConfirmModal
        open={deleteTarget !== null}
        title="تأیید حذف کارت بانکی"
        description={deleteTarget
          ? `آیا از حذف کارت بانک ${BANK_NAMES[deleteTarget.bankKey] || deleteTarget.bank} با شماره ${formatCardNumber(deleteTarget.cardNumber)} مطمئن هستید؟`
          : ""}
        warning={deleteError || "این کارت بلافاصله از کیف پول حذف می‌شود و برای استفاده مجدد باید آن را دوباره ثبت کنید."}
        confirmText="بله، کارت حذف شود"
        cancelText="انصراف"
        loading={deletingCard}
        tone="danger"
        onConfirm={handleDeleteCard}
        onClose={() => {
          if (deletingCard) return;
          setDeleteTarget(null);
          setDeleteError("");
        }}
      />
    </main>
  );
}
