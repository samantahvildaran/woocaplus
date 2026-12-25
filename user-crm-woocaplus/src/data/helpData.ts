export type HelpCategory =
  | "شروع سریع"
  | "کمپین‌ها"
  | "مشتریان"
  | "مالی"
  | "گزارشات"
  | "پشتیبانی";

export type HelpType = "article" | "video";

export type HelpItem = {
  id: string;
  type: HelpType;
  category: HelpCategory;
  featured?: boolean;

  title: string;
  excerpt: string;
  content: string;

  image: string;
  author: string;
  authorAvatar: string;
  authorBio: string;

  publishedAt: string;
  readTime: number;
  duration?: number;
  views: number;

  tags?: string[];
};

export const helpData: HelpItem[] = [
  {
    id: "quick-start",
    type: "article",
    category: "شروع سریع",
    featured: true,
    title: "شروع سریع: اولین کمپین را در ۳ دقیقه بسازید",
    excerpt:
      "در این راهنما قدم‌به‌قدم تنظیمات اولیه، اتصال فروشگاه و ساخت اولین کمپین را انجام می‌دهیم.",
    content: `## هدف این راهنما
این راهنما کمک می‌کند در کوتاه‌ترین زمان، اولین کمپین خود را بسازید.

## مراحل
1. از منوی «ارتباط با سرور»، اتصال را بررسی کنید.
2. وارد «کمپین‌های فروش» شوید و «کمپین جدید» را بزنید.
3. مخاطب، پیام و زمان‌بندی را تعیین کنید.

> نکته: قبل از ارسال، یک تست روی یک لیست کوچک انجام دهید.`,
    image: "/images/help/quick-start.jpg",
    author: "تیم ووکاپلاس",
    authorAvatar: "/images/avatars/team.png",
    authorBio: "راهنماهای رسمی محصول ووکاپلاس.",
    publishedAt: "1404/11/01",
    readTime: 6,
    views: 1240,
    tags: ["شروع", "کمپین", "تنظیمات"],
  },
  {
    id: "customers-segmentation",
    type: "article",
    category: "مشتریان",
    featured: true,
    title: "سگمنت‌بندی مشتریان: ساخت لیست‌های هدفمند برای ارسال",
    excerpt:
      "یاد می‌گیرید چطور با فیلترهای کاربردی، مشتریان را دسته‌بندی و لیست ارسال بسازید.",
    content: `## چه زمانی سگمنت‌بندی لازم است؟
وقتی می‌خواهید پیام مرتبط‌تر و نرخ تبدیل بالاتر داشته باشید.

## پیشنهادهای عملی
- مشتریان جدید: پیام خوش‌آمد و معرفی پیشنهاد اولیه
- مشتریان غیرفعال: آفر بازگشت
- مشتریان VIP: پاداش و امتیاز`,
    image: "/images/help/customers.jpg",
    author: "تیم ووکاپلاس",
    authorAvatar: "/images/avatars/team.png",
    authorBio: "راهنماهای رسمی محصول ووکاپلاس.",
    publishedAt: "1404/11/05",
    readTime: 7,
    views: 860,
    tags: ["مشتری", "لیست ارسال"],
  },
  {
    id: "finance-transactions",
    type: "article",
    category: "مالی",
    featured: false,
    title: "امور مالی: خواندن سوابق و جزئیات تراکنش‌ها",
    excerpt:
      "ساختار گزارش‌های مالی، تفاوت دریافت/پرداخت، و نکات بررسی خطاها را مرور می‌کنیم.",
    content: `## بخش‌های اصلی
- سوابق مالی
- جزئیات دریافت و پرداخت

## نکته
اگر اعداد با گزارش فروشگاه اختلاف دارد، ابتدا بازه زمانی و فیلترها را چک کنید.`,
    image: "/images/help/finance.jpg",
    author: "تیم ووکاپلاس",
    authorAvatar: "/images/avatars/team.png",
    authorBio: "راهنماهای رسمی محصول ووکاپلاس.",
    publishedAt: "1404/11/10",
    readTime: 5,
    views: 430,
    tags: ["مالی", "تراکنش"],
  },
  {
    id: "video-campaign-ai",
    type: "video",
    category: "کمپین‌ها",
    featured: true,
    title: "ویدیو: ساخت کمپین با هوش مصنوعی",
    excerpt:
      "در این ویدیو می‌بینید چطور از AI برای تولید پیام و ساخت کمپین استفاده کنید.",
    content: `## درباره این ویدیو
در این ویدیو روی ساخت کمپین سریع با AI تمرکز می‌کنیم و چند مثال کاربردی می‌زنیم.`,
    image: "/images/help/ai-campaign.jpg",
    author: "تیم ووکاپلاس",
    authorAvatar: "/images/avatars/team.png",
    authorBio: "راهنماهای رسمی محصول ووکاپلاس.",
    publishedAt: "1404/11/12",
    readTime: 0,
    duration: 9,
    views: 2050,
    tags: ["AI", "کمپین", "ویدیو"],
  },
];
