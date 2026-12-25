// src/data/solutionsData.ts
// محتوای راهکارهای فروش فقط از منبع واقعی؛ بدون مقاله/نویسنده تستی.

export type SolutionCategory =
  | "افزایش فروش"
  | "جذب مشتری"
  | "وفادارسازی"
  | "بازاریابی"
  | "استراتژی فروش"
  | "تجربه مشتری";

export type SolutionType = "article" | "video";

export interface SalesSolution {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: SolutionCategory;
  type: SolutionType;
  image: string;
  author: string;
  authorAvatar: string;
  authorBio: string;
  publishedAt: string;
  readTime: number;
  duration?: number;
  views: number;
  featured: boolean;
  tags: string[];
  videoUrl?: string;
}

/** بدون داده ساختگی — تا اتصال CMS/API واقعی خالی می‌ماند */
export const solutionsData: SalesSolution[] = [];
