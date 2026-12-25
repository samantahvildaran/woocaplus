// src/app/(app)/sales-marketing/flash-offers/[id]/page.tsx
"use client";

import Button from "@/components/ui/Button";
import { use } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Package,
  DollarSign,
  Clock,
  Users,
  Link as LinkIcon,
  Calendar,
  Eye,
  Send,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Timer,
  Share2,
  Copy,
  ExternalLink,
  Zap,
  Tag,
  MessageSquare,
} from "lucide-react";
import {
  flashOffersData,
  recipientLabels,
  type OfferStatus,
} from "@/data/flashOffers";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const getStatusBadge = (status: OfferStatus) => {
  if (status === "active") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10b981]/10 px-4 py-2 text-sm font-medium text-[#10b981]">
        <CheckCircle2 size={16} />
        فعال
      </span>
    );
  }
  if (status === "expired") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6b7280]/10 px-4 py-2 text-sm font-medium text-[#6b7280]">
        <XCircle size={16} />
        منقضی شده
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b]/10 px-4 py-2 text-sm font-medium text-[#f59e0b]">
      <Timer size={16} />
      در انتظار ارسال
    </span>
  );
};

export default function FlashOfferDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const offer = flashOffersData.find((o) => o.id === id);

  if (!offer) {
    notFound();
  }

  const discountPercent = Math.round(
    ((offer.originalPrice - offer.discountPrice) / offer.originalPrice) * 100,
  );

  const handleCopyLink = () => {
    if (offer.productLink) {
      navigator.clipboard.writeText(offer.productLink);
      alert("لینک کپی شد!");
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: offer.productName,
        text: offer.message,
        url: offer.productLink || window.location.href,
      });
    }
  };

  return (
    <div className="min-h-screen bg-bg-page p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center gap-3">
          <Link
            href="/sales/flash-offers"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-base bg-bg-panel text-text-secondary transition-colors hover:border-brand hover:text-brand"
          >
            <ArrowRight size={20} />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-text-primary sm:text-2xl">
              جزئیات آفر لحظه‌ای
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              مشاهده اطلاعات کامل آفر
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-border-base bg-bg-panel shadow-sm">
              <div className="border-b border-border-base bg-gradient-to-br from-brand/10 to-brand/5 px-6 py-8">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/20">
                    <Zap size={24} className="text-white" />
                  </div>
                  {getStatusBadge(offer.status)}
                  <span className="rounded-full bg-brand/10 px-3 py-1.5 text-sm font-medium text-white">
                    {offer.duration} ساعته
                  </span>
                </div>

                <h2 className="mb-3 text-2xl font-bold text-text-primary">
                  {offer.productName}
                </h2>

                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-bold text-[#10b981]">
                    {toFa(offer.discountPrice)} تومان
                  </span>
                  <span className="text-lg text-text-muted line-through">
                    {toFa(offer.originalPrice)} تومان
                  </span>
                  <span className="rounded-lg bg-[#ef4444] px-3 py-1 text-sm font-bold text-white">
                    {toFa(discountPercent)}٪ تخفیف
                  </span>
                </div>
              </div>

              <div className="space-y-6 p-6">
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <MessageSquare size={18} className="text-brand" />
                    <h3 className="text-lg font-bold text-text-primary">
                      متن تبلیغاتی
                    </h3>
                  </div>
                  <div className="rounded-xl border border-border-base bg-bg-page p-4">
                    <p className="leading-7 text-text-secondary">
                      {offer.message}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-border-base bg-bg-page p-4">
                    <div className="mb-2 flex items-center gap-2 text-text-muted">
                      <Package size={16} />
                      <span className="text-xs font-medium">نام محصول</span>
                    </div>
                    <p className="font-semibold text-text-primary">
                      {offer.productName}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border-base bg-bg-page p-4">
                    <div className="mb-2 flex items-center gap-2 text-text-muted">
                      <Clock size={16} />
                      <span className="text-xs font-medium">مدت اعتبار</span>
                    </div>
                    <p className="font-semibold text-text-primary">
                      {offer.duration} ساعت
                    </p>
                  </div>

                  <div className="rounded-xl border border-border-base bg-bg-page p-4">
                    <div className="mb-2 flex items-center gap-2 text-text-muted">
                      <DollarSign size={16} />
                      <span className="text-xs font-medium">قیمت اصلی</span>
                    </div>
                    <p className="font-semibold text-text-primary">
                      {toFa(offer.originalPrice)} تومان
                    </p>
                  </div>

                  <div className="rounded-xl border border-border-base bg-bg-page p-4">
                    <div className="mb-2 flex items-center gap-2 text-text-muted">
                      <Tag size={16} />
                      <span className="text-xs font-medium">قیمت با تخفیف</span>
                    </div>
                    <p className="font-semibold text-[#10b981]">
                      {toFa(offer.discountPrice)} تومان
                    </p>
                  </div>
                </div>

                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <Users size={18} className="text-brand" />
                    <h3 className="text-lg font-bold text-text-primary">
                      گیرندگان
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {offer.recipients.map((recipient) => (
                      <span
                        key={recipient}
                        className="rounded-lg border border-border-base bg-bg-page px-4 py-2 text-sm font-medium text-text-secondary"
                      >
                        {recipientLabels[recipient]}
                      </span>
                    ))}
                  </div>
                </div>

                {offer.productLink && (
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <LinkIcon size={18} className="text-brand" />
                      <h3 className="text-lg font-bold text-text-primary">
                        لینک محصول
                      </h3>
                    </div>
                    <div className="flex gap-2">
                      <div className="flex-1 rounded-xl border border-border-base bg-bg-page px-4 py-3">
                        <p
                          className="truncate text-sm text-text-secondary"
                          dir="ltr"
                        >
                          {offer.productLink}
                        </p>
                      </div>
                      <Button onClick={handleCopyLink} variant="primary" size="lg" hideIcon className="flex items-center gap-2 px-4 py-3">
                        <Copy size={16} />
                      </Button>
                      <Button
                        href={offer.productLink}
                        variant="progress"
                        size="icon"
                        icon={ExternalLink}
                        aria-label="باز کردن لینک"
                        title="باز کردن لینک"
                        target="_blank"
                        rel="noopener noreferrer"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-border-base bg-bg-panel p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <TrendingUp size={18} className="text-brand" />
                <h3 className="text-lg font-bold text-text-primary">
                  آمار عملکرد
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="rounded-xl border border-border-base bg-bg-page p-4 text-center">
                  <div className="mb-2 flex items-center justify-center">
                    <Send size={24} className="text-brand" />
                  </div>
                  <p className="mb-1 text-2xl font-bold text-text-primary">
                    {toFa(offer.sentCount)}
                  </p>
                  <p className="text-xs text-text-muted">تعداد ارسال</p>
                </div>

                <div className="rounded-xl border border-border-base bg-bg-page p-4 text-center">
                  <div className="mb-2 flex items-center justify-center">
                    <Eye size={24} className="text-[#3b82f6]" />
                  </div>
                  <p className="mb-1 text-2xl font-bold text-text-primary">
                    {toFa(offer.viewCount)}
                  </p>
                  <p className="text-xs text-text-muted">تعداد بازدید</p>
                </div>

                <div className="rounded-xl border border-border-base bg-bg-page p-4 text-center">
                  <div className="mb-2 flex items-center justify-center">
                    <TrendingUp size={24} className="text-[#10b981]" />
                  </div>
                  <p className="mb-1 text-2xl font-bold text-text-primary">
                    {toFa(offer.clickCount)}
                  </p>
                  <p className="text-xs text-text-muted">تعداد کلیک</p>
                </div>
              </div>

              {offer.sentCount > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-border-base bg-bg-page p-4">
                    <p className="mb-1 text-xs text-text-muted">نرخ بازدید</p>
                    <p className="text-lg font-bold text-[#3b82f6]">
                      {toFa(
                        Math.round((offer.viewCount / offer.sentCount) * 100),
                      )}
                      ٪
                    </p>
                  </div>
                  <div className="rounded-xl border border-border-base bg-bg-page p-4">
                    <p className="mb-1 text-xs text-text-muted">نرخ کلیک</p>
                    <p className="text-lg font-bold text-[#10b981]">
                      {toFa(
                        Math.round((offer.clickCount / offer.viewCount) * 100),
                      )}
                      ٪
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-1 space-y-6">
            <div className="sticky top-6 space-y-6">
              <div className="rounded-2xl border border-border-base bg-bg-panel p-5 shadow-sm">
                <h3 className="mb-4 text-lg font-bold text-text-primary">
                  اطلاعات ارسال
                </h3>

                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg-page">
                      <Calendar size={18} className="text-text-muted" />
                    </div>
                    <div>
                      <p className="text-xs text-text-muted">تاریخ ارسال</p>
                      <p className="mt-1 text-sm font-medium text-text-primary">
                        {offer.sentAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg-page">
                      <Users size={18} className="text-text-muted" />
                    </div>
                    <div>
                      <p className="text-xs text-text-muted">تعداد گیرندگان</p>
                      <p className="mt-1 text-sm font-medium text-text-primary">
                        {offer.recipients.length === 1 &&
                        offer.recipients[0] === "all"
                          ? "همه مشتریان"
                          : `${toFa(offer.recipients.length)} گروه`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg-page">
                      <Clock size={18} className="text-text-muted" />
                    </div>
                    <div>
                      <p className="text-xs text-text-muted">مدت باقیمانده</p>
                      <p className="mt-1 text-sm font-medium text-text-primary">
                        {offer.status === "active"
                          ? `${offer.duration} ساعت`
                          : offer.status === "expired"
                            ? "منقضی شده"
                            : "شروع نشده"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border-base bg-bg-panel p-5 shadow-sm">
                <h3 className="mb-4 text-lg font-bold text-text-primary">
                  عملیات
                </h3>

                <div className="space-y-3">
                  <Button onClick={handleShare} variant="primary" size="lg" hideIcon className="flex w-full items-center justify-center gap-2 px-4 py-3">
                    <Share2 size={16} />
                    اشتراک‌گذاری
                  </Button>

                  <Button
                    href={`/sales/flash-offers/${offer.id}/edit`}
                    variant="pending"
                    size="lg"
                    hideIcon
                    fullWidth
                  >
                    ویرایش آفر
                  </Button>

                  <Button variant="danger" size="lg" hideIcon className="flex w-full items-center justify-center gap-2 px-4 py-3">
                    حذف آفر
                  </Button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#f59e0b]/30 bg-[#f59e0b]/5 p-5">
                <p className="text-xs leading-6 text-text-secondary">
                  <strong className="text-[#f59e0b]">توجه:</strong> این آفر به{" "}
                  {toFa(offer.sentCount)} نفر ارسال شده و{" "}
                  {toFa(offer.viewCount)} بازدید داشته است.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
