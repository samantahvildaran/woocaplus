// فهرست مسیرهای قابل قفل/باز شدن بر اساس پلن (مطابق Sidebar پنل یوزر).
// مسیرهای همیشه-آزاد (داشبورد، پروفایل، پشتیبانی، کیف پول و ...) این‌جا نیستند
// چون مستقل از پلن همیشه در دسترس هستند.
export const MENU_PERMISSION_OPTIONS: { value: string; label: string }[] = [
  { value: "/ai", label: "هوش مصنوعی" },
  { value: "/assistant", label: "دستیار هوش مصنوعی" },
  { value: "/customers", label: "مشتریان" },
  { value: "/campaigns", label: "کمپین‌های فروش" },
  { value: "/sales-marketing", label: "فروش و بازاریابی" },
  { value: "/sales/solutions", label: "راهکارهای فروش" },
  { value: "/rewards/new", label: "ایجاد امتیاز و پاداش" },
  { value: "/rewards/prizes", label: "جوایز و پاداش" },
  { value: "/rewards/lottery", label: "قرعه‌کشی" },
  { value: "/scoring", label: "نرخ امتیاز" },
  { value: "/sales-reports", label: "گزارشات فروش" },
  { value: "/finance", label: "مالی" },
];
