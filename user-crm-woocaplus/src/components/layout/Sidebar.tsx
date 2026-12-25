// components/layout/Sidebar.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  Lock,
  X,
  BrainCircuit,
  Users,
  Megaphone,
  Medal,
  FileBarChart2,
  Server,
  HomeIcon,
  MessageSquare,
  BellRing,
  Percent as PercentIcon,
  Flashlight,
  ListChecks,
  Bot,
  Gift,
  Wand2,
  UserPlus,
  UsersRound,
  PlusCircle,
  BarChart3,
  Ticket,
  TicketCheck,
  TicketPlus,
  Wallet,
  History,
  ArrowRightLeft,
  Target,
  Award,
  Trophy,
  Dice6,
  BookOpen,
  LayoutDashboard,
  ShoppingBag,
  Headphones,
  CreditCard,
  LucideIcon,
  Zap,
  Send,
  Play,
  Eye,
  Package,
  CalendarDays,
  Sparkles,
  Crosshair,
  MousePointerClick,
} from "lucide-react";
import { useEffect, useState } from "react";
import { isPathAllowed } from "@/hooks/useAccessControl";

import icon from "@/../public/icon/icon.webp";
import { THEME_COLORS } from "@/constants/themeColors";
import { currentUser } from "@/data/user"; // ایمپورت دیتای کاربر
import { useUser } from "@/hooks/useUser"; // ایمپورت هوک کاربر
import SmsRechargeModal from "@/components/modals/SmsRechargeModal"; // ایمپورت مودال شارژ پیامک

const { src } = icon;
const WoocaplusLogo = src;

type NavLeaf = {
  label: string;
  href: string;
  icon?: LucideIcon;
  badge?: string;
};
type NavGroup = {
  label: string;
  href: string;
  icon?: LucideIcon;
  badge?: string;
  children?: NavItem[];
};
type NavItem = NavLeaf | NavGroup;

type Category = {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
};

const categories: Category[] = [
  {
    id: "main",
    label: "اصلی",
    icon: LayoutDashboard,
    items: [
      { label: "داشبورد", href: "/", icon: HomeIcon },
      { label: "هوش مصنوعی", href: "/ai", icon: BrainCircuit },
      { label: "دستیار هوش مصنوعی", href: "/assistant", icon: Bot },
    ],
  },
  {
    id: "customers",
    label: "مشتریان",
    icon: Users,
    items: [
      { label: "همه مشتریان", href: "/customers/all", icon: UsersRound },
      { label: "افزودن مشتری", href: "/customers/new", icon: UserPlus },
      { label: "اعضای باشگاه", href: "/customers/club-members", icon: Award },
    ],
  },
  {
    id: "sales",
    label: "فروش و بازاریابی",
    icon: ShoppingBag,
    items: [
      {
        label: "کمپین‌ها",
        href: "/campaigns",
        icon: Megaphone,
        children: [
          {
            label: "لیست کمپین‌ها",
            href: "/campaigns/list-campaigns",
            icon: ListChecks,
          },
          {
            label: "کمپین جدید",
            href: "/campaigns/new-campaigns",
            icon: PlusCircle,
          },
          {
            label: "گزارش کمپین‌ها",
            href: "/campaigns/campaigns-full-report",
            icon: BarChart3,
          },
        ],
      },
      {
        label: "تخفیف و پیشنهاد",
        href: "/sales-marketing/promotions",
        icon: PercentIcon,
        children: [
          {
            label: "پروموشن‌ها",
            href: "/sales-marketing/promotions",
            icon: PercentIcon,
          },
          {
            label: "تخفیف دائمی",
            href: "/sales-marketing/permanent-discount",
            icon: PercentIcon,
          },
          {
            label: "آفر لحظه‌ای",
            href: "/sales-marketing/flash-offers",
            icon: Flashlight,
          },
          {
            label: "باندل هوشمند",
            href: "/sales-marketing/smart-bundle",
            icon: Package,
          },
        ],
      },
      {
        label: "بازاریابی هوشمند",
        href: "/sales-marketing",
        icon: Sparkles,
        children: [
          {
            label: "قصد خرید",
            href: "/sales-marketing/intent-marketing",
            icon: Crosshair,
          },
          {
            label: "تقویم فصلی",
            href: "/sales-marketing/seasonal-calendar",
            icon: CalendarDays,
          },
          {
            label: "اطلاع‌رسانی سریع",
            href: "/sales-marketing/quick-broadcast",
            icon: BellRing,
          },
        ],
      },
      { label: "راهکارهای فروش", href: "/sales/solutions", icon: Target },
    ],
  },
  {
    id: "rewards",
    label: "امتیازدهی و پاداش",
    icon: Medal,
    items: [
      { label: "ایجاد سطح و پاداش", href: "/rewards/new", icon: Gift },
      {
        label: "ایجاد با هوش مصنوعی",
        href: "/rewards/new-ai",
        icon: Wand2,
      },
      { label: "جوایز و پاداش", href: "/rewards/prizes", icon: Trophy },
      { label: "قرعه‌کشی", href: "/rewards/lottery", icon: Dice6 },
    {label: "نرخ امتیاز" , href : "/scoring" , icon : Trophy}
    ],
  },
  {
    id: "reports",
    label: "گزارشات",
    icon: FileBarChart2,
    items: [
      {
        label: "گزارشات فروش",
        href: "/sales-reports",
        icon: FileBarChart2,
        children: [
          {
            label: "خلاصه گزارش",
            href: "/sales-reports/summary",
            icon: BarChart3,
          },
          {
            label: "گزارش‌گیری",
            href: "/sales-reports/generate",
            icon: FileBarChart2,
          },
          {
            label: "تحلیل رفتار بازدید",
            href: "/sales-reports/visit-behavior",
            icon: MousePointerClick,
            badge: "جدید",
          },
        ],
      },
    ],
  },
  {
    id: "finance",
    label: "مالی",
    icon: CreditCard,
    items: [
      {
        label: "امور مالی",
        href: "/finance",
        icon: Wallet,
        children: [
          { label: "سوابق مالی", href: "/finance/history", icon: History },
          {
            label: "جزئیات دریافت و پرداخت",
            href: "/finance/transactions",
            icon: ArrowRightLeft,
          },
        ],
      },
    ],
  },
  {
    id: "support",
    label: "پشتیبانی",
    icon: Headphones,
    items: [
      {
        label: "تیکت و پشتیبانی",
        href: "/support",
        icon: MessageSquare,
        children: [
          { label: "همه تیکت‌ها", href: "/support/tickets", icon: Ticket },
          { label: "تیکت‌های باز", href: "/support/open", icon: TicketCheck },
          { label: "ایجاد تیکت", href: "/support/new", icon: TicketPlus },
        ],
      },
      { label: "راهنمای استفاده", href: "/help", icon: BookOpen },
    ],
  },
];

const bottomItems: NavLeaf[] = [
  { label: "ارتباط با سرور", href: "/server-connection", icon: Server },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  hasPlan?: boolean;
  allowedMenus?: string[] | null;
}

export default function Sidebar({ open, onClose, hasPlan = true, allowedMenus = null }: SidebarProps) {
  const pathname = usePathname();
  const [activeCategory, setActiveCategory] = useState<string>("main");
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  // استیت‌های مربوط به اطلاعات کاربر (ویژه حالت موبایل)
  const user = useUser();
  const { walletBalance = "1200000", smsBalance = "85000" } = currentUser || {};
  const [isSmsModalOpen, setIsSmsModalOpen] = useState(false);
  const [currentSmsBalance, setCurrentSmsBalance] = useState(
    parseInt(smsBalance),
  );
  const [currentWalletBalance, setCurrentWalletBalance] = useState(
    parseInt(walletBalance),
  );

  const handleSmsRecharge = (amount: number) => {
    setCurrentWalletBalance((prev) => prev - amount);
    setCurrentSmsBalance((prev) => prev + amount);
  };

  useEffect(() => {
    const matches = (href: string) =>
      pathname === href || pathname.startsWith(href + "/");

    const itemMatches = (item: NavItem): boolean => {
      if (matches(item.href)) return true;
      if ("children" in item && item.children) {
        return item.children.some((child) => itemMatches(child));
      }
      return false;
    };

    for (const category of categories) {
      if (category.items.some((item) => itemMatches(item))) {
        setActiveCategory(category.id);
        return;
      }
    }
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const currentCategory = categories.find((c) => c.id === activeCategory);

  const NavLeafItem = ({
    href,
    label,
    icon: Icon,
    badge,
  }: NavLeaf & { icon?: LucideIcon }) => {
    const active =
      pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
    const locked = !isPathAllowed(href, hasPlan, allowedMenus);

    if (locked) {
      return (
        <div className="group flex items-center justify-between rounded-xl px-3 py-2.5 opacity-50 cursor-not-allowed">
          <div className="flex items-center gap-3">
            {Icon && (
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bg-panel text-text-muted">
                <Icon size={18} />
              </span>
            )}
            <span className="text-[13px] text-text-muted">{label}</span>
          </div>
          <Lock size={12} className="text-text-muted shrink-0" />
        </div>
      );
    }

    return (
      <Link
        href={href}
        onClick={onClose}
        className={cn(
          "group flex items-center justify-between rounded-xl px-3 py-2.5 font-medium transition-all duration-200",
          active ? "bg-bg-brand-soft" : "hover:bg-bg-brand-soft/50",
        )}
        style={active ? { color: THEME_COLORS.brand800 } : undefined}
      >
        <div className="flex items-center gap-3">
          {Icon && (
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                active ? "text-white" : "bg-bg-panel text-text-secondary",
              )}
              style={{ backgroundColor: active ? THEME_COLORS.brand800 : undefined }}
            >
              <Icon
                size={18}
                className={cn("transition-colors", !active && "group-hover:text-(--icon-hover-color)")}
                style={{ "--icon-hover-color": THEME_COLORS.brand800 } as React.CSSProperties}
              />
            </span>
          )}
          <span className={cn("text-[13px] text-text-primary transition-colors", !active && "group-hover:text-text-primary")}>
            {label}
          </span>
        </div>
        {badge && (
          <span className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: THEME_COLORS.brand800 }}>
            {badge}
          </span>
        )}
      </Link>
    );
  };

  const NavGroupItem = ({
    label,
    href,
    icon: Icon,
    badge,
    children = [],
  }: NavGroup) => {
    /** فقط مسیر خود آیتم یا زیرمسیر مستقیم آن — نه پیشوندهای خیلی کلی */
    const pathMatches = (itemHref: string) =>
      pathname === itemHref || pathname.startsWith(itemHref + "/");

    const itemMatches = (item: NavItem): boolean => {
      if ("children" in item && item.children?.length) {
        // گروه تو در تو: فقط از روی فرزندان فعال شود
        return item.children.some((child) => itemMatches(child));
      }
      return pathMatches(item.href);
    };

    // گروه دارای زیرمنو: فقط وقتی یکی از فرزندان فعال است (یا دقیقاً صفحه هاب گروه)
    // تا مثلاً /sales-marketing هم‌زمان «تخفیف» و «بازاریابی هوشمند» را روشن نکند
    const isActive =
      children.length > 0
        ? children.some((c) => itemMatches(c)) || pathname === href
        : pathMatches(href);

    return (
      <div>
        <div
          className={cn(
            "group flex items-center justify-between rounded-xl px-3 py-2.5 font-medium transition-all duration-200",
            isActive ? "bg-bg-brand-soft" : "hover:bg-bg-brand-soft/50",
          )}
          style={isActive ? { color: THEME_COLORS.brand800 } : undefined}
        >
          <div className="flex items-center gap-3">
            {Icon && (
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                  isActive ? "text-white" : "bg-bg-panel text-text-secondary",
                )}
                style={{
                  backgroundColor: isActive ? THEME_COLORS.brand800 : undefined,
                }}
              >
                <Icon
                  size={18}
                  className={cn(
                    "transition-colors",
                    !isActive && "group-hover:text-[var(--icon-hover-color)]",
                  )}
                  style={
                    {
                      // @ts-ignore
                      "--icon-hover-color": THEME_COLORS.brand800,
                    } as React.CSSProperties
                  }
                />
              </span>
            )}
            <span
              className={cn(
                "text-[13px] text-text-primary transition-colors",
                !isActive && "group-hover:text-text-primary",
              )}
            >
              {label}
            </span>
          </div>
          {badge && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
              style={{ backgroundColor: THEME_COLORS.brand800 }}
            >
              {badge}
            </span>
          )}
        </div>

        <div className="mt-1">
          <div className="mr-6 space-y-1 border-r-2 border-border-base pr-3">
            {children.map((child) => {
              const nestedChildren =
                "children" in child && child.children ? child.children : null;

              if (nestedChildren) {
                const nestedActive =
                  pathname === child.href ||
                  pathname.startsWith(child.href + "/") ||
                  nestedChildren.some(
                    (c) =>
                      pathname === c.href ||
                      pathname.startsWith(c.href + "/"),
                  );
                const NestedIcon = child.icon;

                return (
                  <div key={child.href} className="space-y-1">
                    <div
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[12px] font-semibold",
                        nestedActive
                          ? "text-brand-900"
                          : "text-text-secondary",
                      )}
                    >
                      <span className="flex items-center gap-2">
                        {NestedIcon && <NestedIcon size={15} />}
                        <span>{child.label}</span>
                      </span>
                      {child.badge && (
                        <span
                          className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white"
                          style={{ backgroundColor: THEME_COLORS.brand800 }}
                        >
                          {child.badge}
                        </span>
                      )}
                    </div>
                    <div className="mr-4 space-y-1 border-r border-border-base pr-2">
                      {nestedChildren.map((leaf) => {
                        const LeafIcon = leaf.icon;
                        const leafActive =
                          pathname === leaf.href ||
                          pathname.startsWith(leaf.href + "/");
                        return (
                          <Link
                            key={leaf.href}
                            href={leaf.href}
                            onClick={onClose}
                            className={cn(
                              "group flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-[11px] font-medium transition-all",
                              leafActive
                                ? "bg-bg-brand-soft"
                                : "text-text-muted hover:bg-bg-brand-soft/50",
                            )}
                            style={
                              leafActive
                                ? { color: THEME_COLORS.brand800 }
                                : undefined
                            }
                          >
                            <span className="flex items-center gap-2">
                              {LeafIcon && <LeafIcon size={14} />}
                              <span>{leaf.label}</span>
                            </span>
                            {leaf.badge && (
                              <span
                                className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white"
                                style={{
                                  backgroundColor: THEME_COLORS.brand800,
                                }}
                              >
                                {leaf.badge}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              const ChildIcon = child.icon;
              const childActive =
                pathname === child.href ||
                pathname.startsWith(child.href + "/");

              return (
                <Link
                  key={child.href}
                  href={child.href}
                  onClick={onClose}
                  className={cn(
                    "group flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[12px] font-medium transition-all",
                    childActive
                      ? "bg-bg-brand-soft"
                      : "text-text-secondary hover:bg-bg-brand-soft/50",
                  )}
                  style={
                    childActive ? { color: THEME_COLORS.brand800 } : undefined
                  }
                >
                  <span className="flex items-center gap-2">
                    {ChildIcon && (
                      <span
                        className="transition-colors"
                        style={{
                          color: childActive
                            ? THEME_COLORS.brand800
                            : undefined,
                        }}
                      >
                        <ChildIcon
                          size={16}
                          className={cn(
                            "transition-colors",
                            !childActive &&
                              "group-hover:text-[var(--icon-hover-color)]",
                          )}
                          style={
                            {
                              // @ts-ignore
                              "--icon-hover-color": THEME_COLORS.brand800,
                            } as React.CSSProperties
                          }
                        />
                      </span>
                    )}
                    <span
                      className={cn(
                        "transition-colors",
                        !childActive && "group-hover:text-text-primary",
                      )}
                    >
                      {child.label}
                    </span>
                  </span>
                  {child.badge && (
                    <span
                      className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold text-white"
                      style={{ backgroundColor: THEME_COLORS.brand800 }}
                    >
                      {child.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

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
        <div className="flex h-full w-[72px] flex-col items-center border-l border-border-base bg-bg-panel py-4">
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
              const isActive = activeCategory === category.id;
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
                        ? "text-white"
                        : "text-text-muted hover:bg-bg-brand-soft",
                    )}
                    style={
                      isActive
                        ? {
                            backgroundColor: THEME_COLORS.brand800,
                            boxShadow: `0 8px 20px -8px ${THEME_COLORS.brand800}60`,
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
                      <div className="absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 bg-tooltip-bg" />
                      <div className="relative flex items-center gap-2 whitespace-nowrap rounded-lg bg-tooltip-bg px-3 py-2 shadow-xl">
                        <Icon size={16} color={THEME_COLORS.brand800} />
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

          <div className="my-4 h-px w-10 bg-gradient-to-r from-transparent via-border-base to-transparent" />

          <div className="flex flex-col items-center gap-2">
            {bottomItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(item.href + "/");

              return (
                <div
                  key={item.href}
                  className="relative"
                  onMouseEnter={() => setHoveredCategory(item.href)}
                  onMouseLeave={() => setHoveredCategory(null)}
                >
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-200",
                      isActive
                        ? "text-white"
                        : "text-text-muted hover:bg-bg-brand-soft",
                    )}
                    style={
                      isActive
                        ? {
                            backgroundColor: THEME_COLORS.brand800,
                            boxShadow: `0 8px 20px -8px ${THEME_COLORS.brand800}60`,
                          }
                        : undefined
                    }
                  >
                    {Icon && <Icon size={22} />}
                  </Link>

                  <div
                    className={cn(
                      "pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 transition-all duration-200",
                      hoveredCategory === item.href
                        ? "translate-x-0 opacity-100"
                        : "translate-x-2 opacity-0",
                    )}
                  >
                    <div className="relative">
                      <div className="absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 bg-tooltip-bg" />
                      <div className="relative flex items-center gap-2 whitespace-nowrap rounded-lg bg-tooltip-bg px-3 py-2 shadow-xl">
                        {Icon && (
                          <Icon size={16} color={THEME_COLORS.brand800} />
                        )}
                        <span className="text-sm font-medium text-white">
                          {item.label}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="flex h-full w-64 flex-col border-l border-border-base bg-bg-panel-hard">
          <div className="flex items-center justify-between border-b border-border-base px-4 py-5">
            <div className="flex items-center gap-3">
              {currentCategory && (
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg"
                  style={{
                    backgroundColor: `${THEME_COLORS.brand800}15`,
                    color: THEME_COLORS.brand800,
                  }}
                >
                  <currentCategory.icon size={20} />
                </span>
              )}
              <h1 className="text-lg font-bold text-text-primary">
                {currentCategory?.label || "منو"}
              </h1>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-bg-brand-soft lg:hidden"
            >
              <X size={18} />
            </button>
          </div>

          {/* قسمت جدید: المان‌های هدر که فقط در سایز موبایل نمایش داده می‌شوند */}
          {user && (
            <div className="flex flex-col gap-3 border-b border-border-base p-4 lg:hidden">
              <div className="flex items-center gap-2">
                <Link
                  href="/wallet"
                  onClick={onClose}
                  className="group flex flex-1 items-center gap-2 rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 to-emerald-600/10 px-2 py-2 transition-all"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15">
                    <Wallet size={16} className="text-emerald-600" />
                  </div>
                  <div className="flex-1 text-right">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 block truncate">
                      {currentWalletBalance.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-emerald-600/70 block">
                      تومان
                    </span>
                  </div>
                </Link>

                <button
                  onClick={() => setIsSmsModalOpen(true)}
                  className="group flex flex-1 items-center gap-2 rounded-xl border border-purple-500/30 bg-gradient-to-br from-purple-500/5 to-purple-600/10 px-2 py-2 transition-all text-right"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/15">
                    <MessageSquare size={16} className="text-purple-600" />
                  </div>
                  <div className="flex-1 text-right">
                    <span className="text-xs font-bold text-purple-700 dark:text-purple-400 block truncate">
                      {currentSmsBalance.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-purple-600/70 block">
                      پیامک
                    </span>
                  </div>
                </button>
              </div>

              <Link
                href="/upgrade"
                onClick={onClose}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-brand)]/25 bg-[var(--color-bg-brand-soft)] text-[13px] font-bold text-[var(--color-brand)] transition-all"
              >
                <Zap size={16} />
                <span>ارتقای حساب</span>
              </Link>
            </div>
          )}

          <nav className="custom-scrollbar flex-1 overflow-y-auto px-3 py-4">
            <div className="space-y-1">
              {currentCategory?.items.map((item) =>
                "children" in item && item.children ? (
                  <NavGroupItem
                    key={item.href}
                    label={item.label}
                    href={item.href}
                    icon={item.icon}
                    children={item.children}
                  />
                ) : (
                  <NavLeafItem
                    key={item.href}
                    href={item.href}
                    label={item.label}
                    icon={item.icon}
                  />
                ),
              )}
            </div>
          </nav>
        </aside>
      </div>

      {/* مودال شارژ پیامک که برای دسترسی درون سایدبار نیاز است */}
      <SmsRechargeModal
        isOpen={isSmsModalOpen}
        onClose={() => setIsSmsModalOpen(false)}
        walletBalance={currentWalletBalance}
        currentSmsBalance={currentSmsBalance}
        onRecharge={handleSmsRecharge}
      />
    </>
  );
}
