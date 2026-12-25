import type { FlashOffer } from "@/data/flashOffers";

const STORAGE_KEY = "woocaplus_flash_offers";
export const FLASH_OFFERS_CHANGED_EVENT = "woocaplus_flash_offers_changed";

export function loadFlashOffers(): FlashOffer[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as FlashOffer[]) : [];
  } catch {
    return [];
  }
}

export function saveFlashOffers(list: FlashOffer[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent(FLASH_OFFERS_CHANGED_EVENT));
}
