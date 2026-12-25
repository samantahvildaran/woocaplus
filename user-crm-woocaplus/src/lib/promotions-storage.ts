import type { Promotion } from "@/data/promotions";

const STORAGE_KEY = "woocaplus_promotions";
export const PROMOTIONS_CHANGED_EVENT = "woocaplus_promotions_changed";

export function loadPromotions(): Promotion[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Promotion[]) : [];
  } catch {
    return [];
  }
}

export function savePromotions(list: Promotion[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new CustomEvent(PROMOTIONS_CHANGED_EVENT));
}

export function addPromotion(promotion: Promotion) {
  const list = [promotion, ...loadPromotions()];
  savePromotions(list);
  return list;
}

export function removePromotion(id: string) {
  const list = loadPromotions().filter((p) => p.id !== id);
  savePromotions(list);
  return list;
}
