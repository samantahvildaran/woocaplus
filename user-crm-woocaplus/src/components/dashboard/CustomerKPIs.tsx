"use client";

import {
  TrendingUp,
  TrendingDown,
  Users,
  ShoppingCart,
  UserPlus,
  Megaphone,
} from "lucide-react";
import { THEME_COLORS } from "@/constants/themeColors";
import type { CustomerKPI } from "@/lib/woocaplus-api";
import { SkeletonKpiRow } from "@/components/ui/Skeleton";

const getIcon = (title: string) => {
  switch (title) {
    case "کل مشتریان":
      return Users;
    case "کل فروش":
    case "کل سفارشات":
      return ShoppingCart;
    case "اعضا جدید":
      return UserPlus;
    case "کمپین‌ها":
      return Megaphone;
    default:
      return Users;
  }
};

interface Props {
  kpis: CustomerKPI[];
  loading?: boolean;
}

export default function CustomerKPIs({ kpis, loading = false }: Props) {
  if (loading) {
    return <SkeletonKpiRow count={4} />;
  }

  if (kpis.length === 0) {
    return null;
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((c, index) => {
        const IconComponent = getIcon(c.title);
        const rawDelta = c.delta.trim();
        const signChar = rawDelta.charAt(0);
        const isIncrease = signChar === "+" || c.ok === true;
        const numericPart = rawDelta
          .slice(1)
          .replace("٪", "")
          .replace("%", "")
          .trim();
        const percentageToDisplay = numericPart || "0";
        const isFirstCard = index === 0;

        return (
          <div
            key={c.title}
            className={`group relative overflow-hidden rounded-xl border px-6 py-7 transition-all ${
              isFirstCard
                ? "text-white"
                : `border-border-base bg-bg-panel-alt hover:border-[${THEME_COLORS.brand800}]/30 hover:shadow-lg`
            }`}
            style={
              isFirstCard
                ? {
                    borderColor: THEME_COLORS.brand800,
                    backgroundColor: THEME_COLORS.brand800,
                    boxShadow: `0 10px 30px -10px ${THEME_COLORS.brand800}50`,
                  }
                : undefined
            }
          >
            {isFirstCard && (
              <div className="absolute inset-0 opacity-5">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(255,255,255,0.3),transparent)]" />
              </div>
            )}

            <div className="relative mb-4 flex items-center gap-5">
              <span
                className={`flex rounded-xl p-2.5 transition-all ${
                  isFirstCard
                    ? "bg-white/15"
                    : `bg-[${THEME_COLORS.brand800}]/10 text-[${THEME_COLORS.brand800}] group-hover:text-white`
                }`}
                onMouseEnter={(e) => {
                  if (!isFirstCard)
                    e.currentTarget.style.backgroundColor =
                      THEME_COLORS.brand800;
                }}
                onMouseLeave={(e) => {
                  if (!isFirstCard)
                    e.currentTarget.style.backgroundColor = `${THEME_COLORS.brand800}15`;
                }}
              >
                <IconComponent className="h-[30px] w-[30px]" />
              </span>

              <div className="space-y-1.5 text-right">
                <p
                  className={`text-sm font-medium ${isFirstCard ? "text-white/90" : "text-text-secondary"}`}
                >
                  {c.title}
                </p>
                <p
                  className={`text-[20px] font-bold 3xl:text-3xl ${isFirstCard ? "text-white" : "text-text-primary"}`}
                >
                  {c.value}
                </p>
                {c.note && (
                  <p
                    className={`text-xs ${isFirstCard ? "text-white/80" : "text-text-muted"}`}
                  >
                    {c.note}
                  </p>
                )}
              </div>
            </div>

            <div className="relative flex items-center gap-1.5">
              <div className="flex items-center gap-1">
                <span
                  className={`flex rounded-full px-2.5 py-1.5 ${isFirstCard ? "bg-white/20 text-white" : ""}`}
                  style={
                    !isFirstCard
                      ? {
                          backgroundColor: isIncrease
                            ? `${THEME_COLORS.success}15`
                            : `${THEME_COLORS.danger}15`,
                          color: isIncrease
                            ? THEME_COLORS.success
                            : THEME_COLORS.danger,
                        }
                      : undefined
                  }
                >
                  {isIncrease ? (
                    <TrendingUp className="h-4 w-4" />
                  ) : (
                    <TrendingDown className="h-4 w-4" />
                  )}
                </span>
                <span
                  className={`font-semibold leading-none ${isFirstCard ? "text-white" : "text-text-primary"}`}
                >
                  {signChar}
                  {percentageToDisplay}٪
                </span>
              </div>
              <span
                className={`truncate text-sm leading-none ${isFirstCard ? "text-white/90" : "text-text-secondary"}`}
              >
                نسبت به ماه گذشته
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
