export type PrizeType = "cash" | "product" | "discount";

export type Prize = {
  id: string;
  minPoints: number;
  type: PrizeType;

  cashAmount?: number;

  productIds?: number[];
  isFreeShipping?: boolean;
  payPercent?: number; 

  discountPercent?: number;

  winnersCount: number; 
  endAt: string;
  createdAt: string;
};

export const initialPrizes: Prize[] = [];
