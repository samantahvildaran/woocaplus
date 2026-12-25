const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

export interface Plan {
  id: number;
  name: string;
  slug: string;
  monthlyPrice: number;
  yearlyPrice: number;
  discountPrice: number;
  durationDays: number;
  description: string;
  features: string[];
  color?: string;
  icon?: string;
  maxBusinesses: number;
  sortOrder?: number;
}

export async function getPlans(): Promise<Plan[]> {
  const response = await fetch(`${API_BASE_URL}/plans`);

  if (!response.ok) {
    throw new Error("خطا در دریافت پلن‌ها");
  }

  return response.json();
}
