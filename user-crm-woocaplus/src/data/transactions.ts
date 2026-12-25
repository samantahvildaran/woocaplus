// src/data/transactions.ts

export type TransactionType = "income" | "expense";
export type TransactionStatus = "completed" | "pending" | "failed";

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  reference: string;
  status: TransactionStatus;
}

export const transactionsData: Transaction[] = [];

export const categoryLabels: Record<string, string> = {
  شارژ: "شارژ",
  پیامک: "پیامک",
  تبلیغات: "تبلیغات",
  برداشت: "برداشت",
  پاداش: "پاداش",
  اشتراک: "اشتراک",
  بازگشت: "بازگشت",
};
