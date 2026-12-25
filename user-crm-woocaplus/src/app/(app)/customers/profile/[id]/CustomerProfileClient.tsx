"use client";

import { useState, useEffect } from "react";
import {
  User,
  Calendar,
  Award,
  Phone,
  Mail,
  MapPin,
  IdCard,
  ShoppingCart,
  Package,
  Wallet,
  Star,
} from "lucide-react";
import Image from "next/image";
import ActionBar from "./ActionBar";

const toFa = (n: number) => n.toLocaleString("fa-IR");
const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("fa-IR") : "—";
const formatCurrency = (n: number) => toFa(n) + " تومان";

const statusLabels: Record<string, string> = {
  pending: "در انتظار",
  processing: "در حال پردازش",
  "on-hold": "در حال بررسی",
  completed: "تکمیل شده",
  cancelled: "لغو شده",
  refunded: "مرجوع شده",
  failed: "ناموفق",
};

export default function CustomerProfileClient({ data }: { data: any }) {
  const row = data;
  const orders = data.orders || [];
  const products = data.purchasedProducts || [];
  const totalSpent = data.totalSpent || 0;
  const totalOrders = orders.length;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <ActionBar data={row} />

      {/* هدر پروفایل */}
      <section className="mt-4 rounded-xl border border-border-base bg-bg-panel-alt text-text-primary shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-bg-brand-soft text-brand">
              <User size={22} />
            </div>
            <div>
              <div className="text-[10px] text-text-muted sm:text-[11px]">
                پروفایل مشتری
              </div>
              <div className="text-[15px] font-semibold leading-tight text-text-primary sm:text-[16px]">
                {row.fullName}
              </div>
            </div>
          </div>

          <div className="text-right text-[10px] leading-snug text-text-secondary sm:text-[11px]">
            <div className="flex items-center justify-end gap-1.5">
              <span className="font-medium text-text-primary">
                {row.customerCode}
              </span>
              <span>:کد عضویت</span>
            </div>
            <div className="flex items-center justify-end gap-1.5">
              <span className="font-medium text-text-primary">
                {fmtDate(row.lastPurchaseDate)}
              </span>
              <span>:آخرین خرید</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t border-border-base px-4 py-3 text-[10px] text-text-secondary sm:grid-cols-4 sm:px-5 sm:text-[11px]">
          <div className="flex items-center justify-between gap-2 sm:block">
            <div className="flex items-center gap-1.5 text-text-muted">
              <Calendar size={13} />
              <span>تاریخ ثبت نام</span>
            </div>
            <div className="font-medium text-text-primary">
              {fmtDate(row.createdAt)}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 sm:block">
            <div className="flex items-center gap-1.5 text-text-muted">
              <Award size={13} />
              <span>سطح عضویت</span>
            </div>
            <div className="font-medium text-text-primary">{row.level}</div>
          </div>
          <div className="flex items-center justify-between gap-2 sm:block">
            <div className="flex items-center gap-1.5 text-text-muted">
              <ShoppingCart size={13} />
              <span>تعداد سفارش</span>
            </div>
            <div className="font-medium text-text-primary">
              {toFa(totalOrders)}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 sm:block">
            <div className="flex items-center gap-1.5 text-text-muted">
              <Wallet size={13} />
              <span>مجموع خرید</span>
            </div>
            <div className="font-medium text-text-primary">
              {formatCurrency(totalSpent)}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* اطلاعات پایه */}
        <section className="rounded-xl border border-border-base bg-bg-panel-alt shadow-sm">
          <header className="flex items-center gap-2 border-b border-border-base bg-bg-header-alt px-4 py-2 text-[11px] font-medium text-text-secondary sm:px-5 sm:text-[12px]">
            <IdCard size={15} />
            <span>اطلاعات پایه</span>
          </header>
          <div className="space-y-2 px-4 py-3 text-[11px] text-text-primary sm:px-5 sm:text-[12px]">
            <div className="flex items-center gap-2">
              <User size={13} />
              <span className="text-text-muted">نام:</span>
              <span className="font-medium">{row.fullName}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone size={13} />
              <span className="text-text-muted">موبایل:</span>
              <a className="font-medium text-info" href={`tel:${row.mobile}`}>
                {row.mobile}
              </a>
            </div>
            <div className="flex items-center gap-2">
              <Mail size={13} />
              <span className="text-text-muted">ایمیل:</span>
              <a className="font-medium text-info" href={`mailto:${row.email}`}>
                {row.email}
              </a>
            </div>
            {row.province && (
              <div className="flex items-center gap-2">
                <MapPin size={13} />
                <span className="text-text-muted">استان/شهر:</span>
                <span className="font-medium">
                  {row.province}
                  {row.city ? ` - ${row.city}` : ""}
                </span>
              </div>
            )}
            {row.address && (
              <div className="flex items-start gap-2">
                <MapPin size={13} className="mt-0.5" />
                <span className="text-text-muted">آدرس:</span>
                <span className="font-medium">{row.address}</span>
              </div>
            )}
          </div>
        </section>

        {/* امتیازات و کیف پول */}
        <div className="grid grid-cols-2 gap-4">
          <section className="rounded-xl border border-border-base bg-bg-panel-alt shadow-sm">
            <header className="flex items-center gap-2 border-b border-border-base bg-bg-header-alt px-4 py-2 text-[11px] font-medium text-text-secondary sm:text-[12px]">
              <Star size={15} />
              <span>امتیازات</span>
            </header>
            <div className="space-y-2 px-4 py-3">
              <div className="rounded-xl border border-border-base p-2">
                <div className="mb-0.5 text-[10px] text-text-muted">
                  امتیاز کل
                </div>
                <div className="text-[14px] font-bold text-text-primary">
                  {toFa(row.totalPoints)}
                </div>
              </div>
              <div className="rounded-xl border border-border-base p-2">
                <div className="mb-0.5 text-[10px] text-text-muted">
                  قابل استفاده
                </div>
                <div className="text-[14px] font-bold text-success">
                  {toFa(row.usablePoints)}
                </div>
              </div>
              <div className="rounded-xl border border-border-base p-2">
                <div className="mb-0.5 text-[10px] text-text-muted">
                  سطح عضویت
                </div>
                <div className="text-[14px] font-bold text-info">
                  {row.level}
                </div>
              </div>
            </div>
          </section>
          <section className="rounded-xl border border-border-base bg-bg-panel-alt shadow-sm">
            <header className="flex items-center gap-2 border-b border-border-base bg-bg-header-alt px-4 py-2 text-[11px] font-medium text-text-secondary sm:text-[12px]">
              <Wallet size={15} />
              <span>کیف پول</span>
            </header>
            <div className="space-y-2 px-4 py-3">
              <div className="rounded-xl border border-border-base p-2">
                <div className="mb-0.5 text-[10px] text-text-muted">موجودی</div>
                <div className="text-[14px] font-bold text-text-primary">
                  {toFa(row.walletBalance || 0)}
                </div>
              </div>
              <div className="rounded-xl border border-border-base p-2">
                <div className="mb-0.5 text-[10px] text-text-muted">
                  واریزی ها
                </div>
                <div className="text-[14px] font-bold text-success">
                  {toFa(row.totalDeposits || 0)}
                </div>
              </div>
              <div className="rounded-xl border border-border-base p-2">
                <div className="mb-0.5 text-[10px] text-text-muted">
                  برداشت ها
                </div>
                <div className="text-[14px] font-bold text-danger">
                  {toFa(row.totalWithdrawals || 0)}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* سفارشات + محصولات */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* سفارشات */}
        <section className="rounded-xl border border-border-base bg-bg-panel-alt shadow-sm">
          <header className="flex items-center gap-2 border-b border-border-base bg-bg-header-alt px-4 py-2 text-[11px] font-medium text-text-secondary sm:px-5 sm:text-[12px]">
            <ShoppingCart size={15} />
            <span>سفارشات ({toFa(totalOrders)})</span>
          </header>
          <div className="overflow-x-auto">
            <table className="min-w-full text-[11px] sm:text-[12px]">
              <thead>
                <tr className="border-b border-border-base bg-bg-header-alt text-[10px] font-medium text-text-secondary sm:text-[11px]">
                  <th className="px-3 py-2 text-right">شماره</th>
                  <th className="px-3 py-2 text-right">تاریخ</th>
                  <th className="px-3 py-2 text-right">مبلغ</th>
                  <th className="px-3 py-2 text-right">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o: any) => (
                  <tr
                    key={o.id}
                    className="border-b border-border-row transition-colors hover:bg-bg-brand-soft"
                  >
                    <td className="px-3 py-2 font-mono text-text-primary">
                      #{o.wpOrderId || o.orderNumber}
                    </td>
                    <td className="px-3 py-2 text-text-secondary">
                      {fmtDate(o.dateCreated)}
                    </td>
                    <td className="px-3 py-2 font-medium text-text-primary">
                      {formatCurrency(o.total)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          o.status === "completed"
                            ? "border border-success/40 bg-success/10 text-success"
                            : o.status === "processing"
                              ? "border border-info/40 bg-info/10 text-info"
                              : "border border-text-muted/40 bg-text-muted/10 text-text-muted"
                        }`}
                      >
                        {statusLabels[o.status] || o.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-4 text-center text-[11px] text-text-muted"
                    >
                      سفارشی ثبت نشده
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* محصولات خریداری شده */}
        <section className="rounded-xl border border-border-base bg-bg-panel-alt shadow-sm">
          <header className="flex items-center gap-2 border-b border-border-base bg-bg-header-alt px-4 py-2 text-[11px] font-medium text-text-secondary sm:px-5 sm:text-[12px]">
            <Package size={15} />
            <span>کالاهای خریداری شده ({toFa(products.length)})</span>
          </header>
          <div className="overflow-x-auto">
            <table className="min-w-full text-[11px] sm:text-[12px]">
              <thead>
                <tr className="border-b border-border-base bg-bg-header-alt text-[10px] font-medium text-text-secondary sm:text-[11px]">
                  <th className="px-3 py-2 text-right">نام محصول</th>
                  <th className="px-3 py-2 text-right">تعداد</th>
                  <th className="px-3 py-2 text-right">جمع کل</th>
                  <th className="px-3 py-2 text-right">آخرین خرید</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p: any, i: number) => (
                  <tr
                    key={i}
                    className="border-b border-border-row transition-colors hover:bg-bg-brand-soft"
                  >
                    <td className="px-3 py-2 font-medium text-text-primary">
                      {p.productName}
                    </td>
                    <td className="px-3 py-2 text-text-secondary">
                      {toFa(p.quantity)} عدد
                    </td>
                    <td className="px-3 py-2 font-medium text-text-primary">
                      {formatCurrency(p.total)}
                    </td>
                    <td className="px-3 py-2 text-text-secondary">
                      {fmtDate(p.orderDate)}
                    </td>
                  </tr>
                ))}
                {products.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-4 text-center text-[11px] text-text-muted"
                    >
                      محصولی خریداری نشده
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
