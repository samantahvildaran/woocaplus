// src/data/flashOffers.ts

export type OfferDuration = "24" | "48";
export type RecipientType = "club" | "site" | "inactive" | "all";
export type OfferStatus = "active" | "expired" | "pending";

export interface FlashOffer {
  id: string;
  productName: string;
  originalPrice: number;
  discountPrice: number;
  duration: OfferDuration;
  message: string;
  recipients: RecipientType[];
  productLink: string;
  status: OfferStatus;
  sentAt: string;
  sentCount: number;
  viewCount: number;
  clickCount: number;
}

/** آفرهای لحظه‌ای — بدون داده ساختگی */
export const flashOffersData: FlashOffer[] = [];

export const recipientLabels: Record<RecipientType, string> = {
  club: "اعضا باشگاه",
  site: "اعضا سایت",
  inactive: "مشتریان غیرفعال",
  all: "ارسال به همه",
};
