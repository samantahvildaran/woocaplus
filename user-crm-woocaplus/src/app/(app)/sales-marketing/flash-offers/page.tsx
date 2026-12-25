// src/app/(app)/sales-marketing/flash-offers/page.tsx
"use client";

import { useEffect, useState } from "react";
import { Zap } from "lucide-react";
import CreateOfferForm from "@/components/flash-offers/CreateOfferForm";
import OffersList from "@/components/flash-offers/OffersList";
import SuccessNotification from "@/components/ui/SuccessNotification";
import SiteConnectionGate from "@/components/ui/SiteConnectionGate";
import { SkeletonForm } from "@/components/ui/Skeleton";
import {
  type FlashOffer,
  type OfferDuration,
  type RecipientType,
  type OfferStatus,
} from "@/data/flashOffers";
import {
  loadFlashOffers,
  saveFlashOffers,
} from "@/lib/flash-offers-storage";

const toFa = (n: number) => n.toLocaleString("fa-IR");

export default function FlashOffersPage() {
  const [offers, setOffers] = useState<FlashOffer[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    setOffers(loadFlashOffers());
    setHydrated(true);
  }, []);

  const persist = (next: FlashOffer[]) => {
    setOffers(next);
    saveFlashOffers(next);
  };

  const handleCreateOffer = async (offerData: {
    productName: string;
    originalPrice: number;
    discountPrice: number;
    duration: OfferDuration;
    message: string;
    recipients: RecipientType[];
    productLink: string;
  }) => {
    setIsSubmitting(true);
    try {
      const newOffer: FlashOffer = {
        id: crypto.randomUUID(),
        ...offerData,
        status: "pending",
        sentAt:
          new Date().toLocaleDateString("fa-IR") +
          " - " +
          new Date().toLocaleTimeString("fa-IR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        sentCount: 0,
        viewCount: 0,
        clickCount: 0,
      };
      persist([newOffer, ...offers]);
      setSuccessMessage(`آفر «${offerData.productName}» ذخیره شد.`);
      setShowSuccess(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = (id: string, currentStatus: OfferStatus) => {
    const next = offers.map((offer) => {
      if (offer.id !== id) return offer;
      let newStatus: OfferStatus = currentStatus;
      if (currentStatus === "active") newStatus = "pending";
      else if (currentStatus === "pending") newStatus = "active";
      return { ...offer, status: newStatus };
    });
    persist(next);
  };

  return (
    <div className="min-h-screen bg-bg-page p-4 sm:p-6 lg:p-8">
      <SuccessNotification
        title="عملیات موفق"
        message={successMessage}
        show={showSuccess}
        onClose={() => setShowSuccess(false)}
        duration={5000}
        type="success"
      />

      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-text-primary sm:text-2xl">
              آفرهای لحظه‌ای
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              ارسال پیشنهادات ویژه با زمان محدود به مشتریان
            </p>
          </div>
          {hydrated && (
            <div className="flex items-center gap-2 rounded-xl border border-brand/30 bg-bg-brand-soft px-4 py-2">
              <Zap size={18} className="text-brand" />
              <span className="text-sm font-medium text-brand">
                {toFa(offers.filter((o) => o.status === "active").length)} آفر
                فعال
              </span>
            </div>
          )}
        </div>

        <SiteConnectionGate skeleton="form">
          {!hydrated ? (
            <SkeletonForm fields={6} />
          ) : (
            <>
              <CreateOfferForm
                onSubmit={handleCreateOffer}
                isSubmitting={isSubmitting}
              />
              <OffersList
                offers={offers}
                onToggleStatus={handleToggleStatus}
              />
            </>
          )}
        </SiteConnectionGate>
      </div>
    </div>
  );
}
