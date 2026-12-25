// components/layout/Sidebar.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  X,
  Users,
  Package,
  MessageSquare,
  Briefcase,
  DollarSign,
  Settings,
  HomeIcon,
  List,
  UserPlus,
  PackagePlus,
  Sparkles,
  Ticket,
  TicketCheck,
  TicketPlus,
  Send,
  UserCog,
  UserRoundPlus,
  ClipboardList,
  PresentationIcon,
  Target,
  UserX,
  Receipt,
  LayoutDashboard,
  Loader2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useUser } from "@/hooks/useUser";
import icon from "@/../public/icon/icon.webp";

const { src } = icon;
const WoocaplusLogo = src;

type NavIcon = React.ComponentType<{ size?: number; className?: string }>;
type NavLeaf = { label: string; href: string; icon?: NavIcon; badge?: string };

type Category = {
  id: string;
  label: string;
  icon: NavIcon;
  menuId: string;
  items: NavLeaf[];
};

const BRAND_COLOR = "#3b82f6";

const allCategories: Category[] = [
  {
    id: "main",
    label: "اصلی",
    icon: LayoutDashboard,
    menuId: "dashboard",
    items: [{ label: "داشبورد", href: "/", icon: HomeIcon }],
  },
  {
    id: "customers",
    label: "مشتریان",
    icon: Users,
    menuId: "customers",
    items: [
      { label: "لیست مشتریان", href: "/customers/list", icon: List },
      { label: "ثبت مشتری جدید", href: "/customers/new", icon: UserPlus },
    ],
  },
  {
    id: "packages",
    label: "پکیج ها",
    icon: Package,
    menuId: "packages",
    items: [
      { label: "لیست پکیج ها", href: "/packages/list", icon: List },
      { label: "افزودن پکیج", href: "/packages/new", icon: PackagePlus },
      { label: "افزودن ویژگی", href: "/packages/new-feature", icon: Sparkles },
    ],
  },
  {
    id: "support",
    label: "پشتیبانی",
    icon: MessageSquare,
    menuId: "support",
    items: [
      { label: "همه تیکت‌ها", href: "/support/tickets", icon: Ticket },
      { label: "تیکت‌های باز", href: "/support/open", icon: TicketCheck },
      { label: "ایجاد تیکت", href: "/support/new", icon: TicketPlus },
      { label: "پیام کوتاه", href: "/support/send-short-message", icon: Send },
    ],
  },
  {
    id: "employees",
    label: "کارمندان",
    icon: Briefcase,
    menuId: "employees",
    items: [
      { label: "مدیریت کارمندان", href: "/employees/manage", icon: UserCog },
      { label: "افزودن کارمند", href: "/employees/new", icon: UserRoundPlus },
      {
        label: "سطح دسترسی و سمت",
        href: "/employees/permissions",
        icon: ClipboardList,
      },
    ],
  },
  {
    id: "marketing",
    label: "بازاریابی",
    icon: PresentationIcon,
    menuId: "marketing",
    items: [
      {
        label: "بازاریابی هوشمند",
        href: "/sales-marketing/smart-marketing",
        icon: Sparkles,
      },
      {
        label: "مدیریت فروش",
        href: "/sales-marketing/sales-management",
        icon: ClipboardList,
      },
      {
        label: "کمپین های فروش",
        href: "/sales-marketing/sales-campaigns",
        icon: Target,
      },
      {
        label: "کاربران غیرفعال",
        href: "/sales-marketing/inactive-users",
        icon: UserX,
      },
    ],
  },
  {
    id: "finance",
    label: "مالی",
    icon: DollarSign,
    menuId: "finance",
    items: [{ label: "گزارشات مالی", href: "/finance/reports", icon: Receipt }],
  },
  {
    id: "settings",
    label: "تنظیمات",
    icon: Settings,
    menuId: "settings",
    items: [{ label: "تنظیمات", href: "/settings", icon: Settings }],
  },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { permissionMenus, loading } = useUser();
  const [activeCategory, setActiveCategory] = useState<string>("main");
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  const categories = allCategories.filter((cat) =>
    permissionMenus.includes(cat.menuId),
  );

  // فقط بار اول activeCategory رو از روی pathname تنظیم کن
  const [initialized, setInitialized] = useState(false);
  useEffect(() => {
    if (!initialized && categories.length > 0) {
      for (const category of categories) {
        for (const item of category.items) {
          if (
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href + "/"))
          ) {
            setActiveCategory(category.id);
            setInitialized(true);
            return;
          }
        }
      }
      setInitialized(true);
    }
  }, [categories, pathname, initialized]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const currentCategory =
    categories.find((c) => c.id === activeCategory) || categories[0];

  const NavLeafItem = ({
    href,
    label,
    icon: Icon,
  }: NavLeaf & { icon?: NavIcon }) => {
    const active =
      pathname === href || (href !== "/" && pathname.startsWith(href + "/"));

    return (
      <Link
        href={href}
        onClick={onClose}
        className={cn(
          "group flex items-center justify-between rounded-xl px-3 py-2.5 font-medium transition-all duration-200",
          active
            ? "bg-[#3b82f6]/10 text-[#3b82f6]"
            : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-[#1e1e1e]/50",
        )}
      >
        <div className="flex items-center gap-3">
          {Icon && (
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                active
                  ? "bg-[#3b82f6] text-white"
                  : "bg-white text-gray-500 dark:bg-[#0a0a0a] dark:text-gray-400",
              )}
            >
              <Icon size={18} />
            </span>
          )}
          <span className="text-[13px]">{label}</span>
        </div>
      </Link>
    );
  };

  if (loading) {
    return (
      <div
        className={cn(
          "fixed right-0 top-0 z-50 flex h-full transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex h-full w-[72px] flex-col items-center border-l border-gray-200 bg-white py-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <Link href="/" className="mb-8">
            <Image
              src={WoocaplusLogo}
              alt="Woocaplus"
              width={44}
              height={44}
              className="rounded-xl"
            />
          </Link>
        </div>
        <aside className="flex h-full w-64 items-center justify-center border-l border-gray-200 bg-gray-50/80 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]/80">
          <Loader2 className="h-6 w-6 animate-spin text-[#3b82f6]" />
        </aside>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <>
        {open && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden"
            onClick={onClose}
          />
        )}
        <div
          className={cn(
            "fixed right-0 top-0 z-50 flex h-full transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
            open ? "translate-x-0" : "translate-x-full",
          )}
        >
          <div className="flex h-full w-[72px] flex-col items-center border-l border-gray-200 bg-white py-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
            <Link href="/" onClick={onClose} className="mb-8">
              <Image
                src={WoocaplusLogo}
                alt="Woocaplus"
                width={44}
                height={44}
                className="rounded-xl"
              />
            </Link>
          </div>
          <aside className="flex h-full w-64 flex-col border-l border-gray-200 bg-gray-50/80 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]/80">
            <div className="flex items-center justify-between border-b border-gray-200 px-4 py-5 dark:border-[#1e1e1e]/50">
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                دسترسی محدود
              </h1>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 lg:hidden dark:hover:bg-[#1e1e1e]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
              شما به هیچ منویی دسترسی ندارید.
            </div>
          </aside>
        </div>
      </>
    );
  }

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden"
          onClick={onClose}
        />
      )}

      <div
        className={cn(
          "fixed right-0 top-0 z-50 flex h-full transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex h-full w-[72px] flex-col items-center border-l border-gray-200 bg-white py-4 dark:border-[#1e1e1e]/50 dark:bg-[#0f0f0f]">
          <Link href="/" onClick={onClose} className="mb-8">
            <Image
              src={WoocaplusLogo}
              alt="Woocaplus"
              width={44}
              height={44}
              className="rounded-xl transition-transform hover:scale-105"
            />
          </Link>

          <div className="flex flex-1 flex-col items-center gap-2">
            {categories.map((category) => {
              const Icon = category.icon;
              const isActive = currentCategory?.id === category.id;
              const isHovered = hoveredCategory === category.id;

              return (
                <div
                  key={category.id}
                  className="relative"
                  onMouseEnter={() => setHoveredCategory(category.id)}
                  onMouseLeave={() => setHoveredCategory(null)}
                >
                  <button
                    onClick={() => setActiveCategory(category.id)}
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200",
                      isActive
                        ? "text-white shadow-lg"
                        : "text-gray-400 hover:bg-gray-100 dark:text-gray-500 dark:hover:bg-[#1e1e1e]",
                    )}
                    style={
                      isActive
                        ? {
                            backgroundColor: BRAND_COLOR,
                            boxShadow: `0 8px 20px -8px ${BRAND_COLOR}99`,
                          }
                        : undefined
                    }
                  >
                    <Icon size={22} />
                  </button>

                  <div
                    className={cn(
                      "pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 transition-all duration-200",
                      isHovered
                        ? "translate-x-0 opacity-100"
                        : "translate-x-2 opacity-0",
                    )}
                  >
                    <div className="relative">
                      <div className="absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 bg-gray-900 dark:bg-gray-700" />
                      <div className="relative flex items-center gap-2 whitespace-nowrap rounded-lg bg-gray-900 px-3 py-2 shadow-xl dark:bg-gray-700">
                        <Icon size={16} className="text-[#3b82f6]" />
                        <span className="text-sm font-medium text-white">
                          {category.label}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="flex h-full w-64 flex-col border-l border-gray-200 bg-gray-50/80 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a]/80">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-5 dark:border-[#1e1e1e]/50">
            <div className="flex items-center gap-3">
              {currentCategory && (
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: `${BRAND_COLOR}15`,
                    color: BRAND_COLOR,
                  }}
                >
                  <currentCategory.icon size={20} />
                </span>
              )}
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                {currentCategory?.label || "منو"}
              </h1>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 lg:hidden dark:hover:bg-[#1e1e1e]"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4">
            <div className="space-y-1">
              {currentCategory?.items.map((item) => (
                <NavLeafItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  icon={item.icon}
                />
              ))}
            </div>
          </nav>
        </aside>
      </div>
    </>
  );
}
