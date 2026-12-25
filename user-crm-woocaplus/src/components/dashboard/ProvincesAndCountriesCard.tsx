"use client";

import { useMemo } from "react";
import { IranMap } from "react-iran-map";
import { useDashboardLists } from "./DashboardDataContext";
import { useTheme } from "@/theme/ThemeContext";
import { SkeletonWidget } from "@/components/ui/Skeleton";

const provinceDisplayNames: Record<string, string> = {
  tehran: "تهران",
  alborz: "البرز",
  isfahan: "اصفهان",
  razaviKhorasan: "خراسان رضوی",
  fars: "فارس",
  mazandaran: "مازندران",
  gilan: "گیلان",
  eastAzerbaijan: "آذربایجان شرقی",
  westAzerbaijan: "آذربایجان غربی",
  kerman: "کرمان",
  khuzestan: "خوزستان",
  qom: "قم",
  yazd: "یزد",
  bushehr: "بوشهر",
  hormozgan: "هرمزگان",
  zanjan: "زنجان",
  qazvin: "قزوین",
  markazi: "مرکزی",
  kermanshah: "کرمانشاه",
  kurdistan: "کردستان",
  lorestan: "لرستان",
  kohgiluyehAndBoyerAhmad: "کهگیلویه و بویراحمد",
  chaharmahalandBakhtiari: "چهارمحال و بختیاری",
  sistanAndBaluchestan: "سیستان و بلوچستان",
  northKhorasan: "خراسان شمالی",
  southKhorasan: "خراسان جنوبی",
  golestan: "گلستان",
  semnan: "سمنان",
  ilam: "ایلام",
  ardabil: "اردبیل",
  hamadan: "همدان",
};

export default function ProvincesAndCountriesCard({
  className = "",
}: {
  className?: string;
}) {
  const { customers, listsLoading, listsLoaded, listsError } = useDashboardLists();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const provincesCustomers = useMemo(() => {
    // همه‌ی استان‌ها با مقدار صفر مقداردهی اولیه می‌شوند تا نقشه به‌جای
    // undefined (که رنگ پیش‌فرض/سیاه نمایش می‌داد) همیشه مقدار عددی داشته باشد.
    const counts: Record<string, number> = {};
    for (const key of Object.keys(provinceDisplayNames)) {
      counts[key] = 0;
    }

    for (const c of customers) {
      const key = c.province;
      if (!key || !provinceDisplayNames[key]) continue;
      counts[key] = (counts[key] || 0) + 1;
    }

    return counts;
  }, [customers]);

  const total = useMemo(
    () => Object.values(provincesCustomers).reduce((a, b) => a + b, 0),
    [provincesCustomers],
  );

  const topProvinces = useMemo(() => {
    return Object.entries(provincesCustomers)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([key, val]) => ({
        key,
        name: provinceDisplayNames[key] ?? key,
        value: val,
      }));
  }, [provincesCustomers]);

  if (listsLoading || !listsLoaded) return <SkeletonWidget className={className} />;
  if (listsError) {
    return <div className={`rounded-2xl border border-border-base bg-bg-panel-alt p-6 text-center text-sm text-danger ${className}`} role="alert">{listsError}</div>;
  }
  if (total === 0) {
    return <div className={`rounded-2xl border border-border-base bg-bg-panel-alt p-6 text-center text-sm text-text-muted ${className}`}>اطلاعاتی برای نمایش یافت نشد.</div>;
  }

  return (
    <div
      className={`
        rounded-2xl border border-border-base bg-bg-panel-alt p-4 shadow-sm
        transition-all hover:shadow-md hover:shadow-brand/10
        sm:p-6
        ${className}
      `}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-bold text-text-primary">
          بیشتر مشتریان از شهرها :
        </h2>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2 lg:items-center">
        <section className="order-2 space-y-4 sm:space-y-6 lg:order-1">
          {topProvinces.map((p, idx) => {
            const max = topProvinces[0].value || 1;
            const percent = total > 0 ? Math.round((p.value / max) * 100) : 0;
            const colors = ["#24543e", "#e3d46f", "#fdb913", "#9ca3af"];
            const color = colors[idx % colors.length];
            return (
              <div key={p.key}>
                <div className="mb-1.5 flex items-center justify-between text-xs sm:mb-2">
                  <span className="font-bold text-text-secondary">
                    {p.name}
                  </span>
                  <span className="font-medium text-text-muted">
                    {p.value.toLocaleString("fa-IR")}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-bg-header-alt sm:h-3">
                  <div
                    className="relative h-2.5 rounded-full transition-all sm:h-3"
                    style={{
                      width: `${percent}%`,
                      backgroundColor: color,
                    }}
                  >
                    <span
                      className="
                        absolute -end-1 top-1/2 size-1.5 -translate-y-1/2
                        rounded-full border border-border-base bg-bg-panel-alt shadow-sm
                        sm:size-2
                      "
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        <section className="order-1 flex items-center justify-center lg:order-2">
          <div className="w-full max-w-[280px] overflow-x-auto overflow-y-hidden rounded-lg sm:max-w-[320px] md:max-w-[360px] lg:max-w-full lg:overflow-visible [&_path]:!stroke-text-primary [&_path]:!stroke-[1px]">
            <div className="w-[400px] lg:w-full [&_svg]:!h-auto [&_svg]:!w-full">
              <IranMap
                key={`${resolvedTheme}-${JSON.stringify(provincesCustomers)}`}
                data={provincesCustomers}
                width={400}
                textColor={isDark ? "#e4e4e7" : "#3f3f46"}
                colorRange={isDark ? "110, 231, 183" : "36, 84, 62"}
                deactiveProvinceColor={isDark ? "#3f3f46" : "#f3f4f6"}
                selectedProvinceColor="#24543e"
                defaultSelectedProvince=""
                tooltipTitle="تعداد مشتریان: "
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
