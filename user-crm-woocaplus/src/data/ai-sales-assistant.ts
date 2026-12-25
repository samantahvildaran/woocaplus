// data/ai-sales-assistant.ts

export interface Customer {
  id: string;
  name: string;
  phone: string;
  lastPurchaseDate: string;
  totalPurchases: number;
  lastPurchaseAmount: number;
}

export interface AISuggestion {
  id: string;
  title: string;
  description: string;
  href: string;
  stats: {
    totalCustomers: number;
    smsCost: number;
    adsCost: number;
    conversionRate: number;
  };
  customers: Customer[];
  createdAt: string;
}

export const aiSuggestions: AISuggestion[] = [];

export function getSuggestionById(id: string): AISuggestion | undefined {
  return aiSuggestions.find((s) => s.id === id);
}
