"use client";

import { useMemo, useState } from "react";
import { Box, Flex, Text } from "rizzui";
import { SkeletonWidget } from "@/components/ui/Skeleton";
import cn from "@/utils/class-names";
import { ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useDashboardLists } from "./DashboardDataContext";

const COLORS = [
  "#fdb913",
  "#e3d46f",
  "#24543e",
  "#9ca3af",
  "#60a5fa",
];

const NO_TIER_LABEL = "بدون سطح";

const calculatePercentage = (part: number, total: number) =>
  total > 0 ? ((part / total) * 100).toFixed(2) : "0";

const toFa = (n: number) => n.toLocaleString("fa-IR");

function WidgetCard({
  title,
  children,
  className,
  headerClassName,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
  headerClassName?: string;
}) {
  return (
    <Box
      className={cn(
        "rounded-xl border border-border-base bg-bg-panel-alt p-5 shadow-sm",
        className
      )}
    >
      <Flex
        justify="between"
        align="center"
        className={cn("mb-6", headerClassName)}
      >
        <Text className="text-[18px] font-bold text-text-primary">{title}</Text>
      </Flex>
      {children}
    </Box>
  );
}

export default function MembershipTiersDonut({
  className,
}: {
  className?: string;
}) {
  const [, setActiveIndex] = useState(0);
  const { customers, listsLoading, listsLoaded, listsError } = useDashboardLists();

  const { data, valueSum } = useMemo(() => {
    // چون کاربر می‌تواند تعداد دلخواهی سطح بسازد، فقط ۵ سطحی که بیشترین
    // درصد عضو دارند در نمودار نمایش داده می‌شوند (طبق تصمیم کارفرما).
    const counts = new Map<string, number>();

    for (const c of customers) {
      if (!c.isMember) continue;
      const tierName = c.loyaltyTier?.trim() || NO_TIER_LABEL;
      counts.set(tierName, (counts.get(tierName) || 0) + 1);
    }

    const valueSum = Array.from(counts.values()).reduce((a, b) => a + b, 0);

    const sorted = Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return { data: sorted, valueSum };
  }, [customers]);

  const onPieEnter = (_: unknown, index: number) => {
    setActiveIndex(index);
  };

  if (listsLoading || !listsLoaded) return <SkeletonWidget className={className} />;
  if (listsError) {
    return <WidgetCard title="درصد اعضا" className={className}><p role="alert" className="text-center text-sm text-danger">{listsError}</p></WidgetCard>;
  }
  if (data.length === 0) {
    return <WidgetCard title="درصد اعضا" className={className}><p className="text-center text-sm text-text-muted">اطلاعاتی برای نمایش یافت نشد.</p></WidgetCard>;
  }

  return (
    <WidgetCard
      title="درصد اعضا"
      className={cn("@container", className)}
      headerClassName="mb-6 lg:mb-0"
    >
      <Box className="relative mx-auto size-[290px] @sm:size-[340px]">
        <ResponsiveContainer
          width="100%"
          height="100%"
          className="relative z-10"
        >
          <PieChart>
            <Pie
              cx="50%"
              cy="50%"
              dataKey="value"
              innerRadius="42%"
              outerRadius="70%"
              fill="#8884d8"
              paddingAngle={4}
              data={data}
              onMouseEnter={onPieEnter}
              cornerRadius={6}
              label
            >
              {data.map((_, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                  stroke={COLORS[index % COLORS.length]}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <Box className="absolute inset-24 flex flex-col items-center justify-center rounded-full shadow-[0px_4px_20px_0px_rgba(0,0,0,0.08)] bg-bg-panel">
          <Text className="text-center text-text-muted">کل اعضا</Text>
          <Text className="text-xl font-semibold text-text-primary">
            {toFa(valueSum)}
          </Text>
        </Box>
      </Box>

      <Flex justify="center" className="flex-wrap gap-4 @lg:gap-8">
          {data.map((item, index) => (
            <Box key={item.name}>
              <Flex align="center" gap="1">
                <span
                  className="me-2 h-2.5 w-3.5 flex-shrink-0 rounded-sm"
                  style={{ backgroundColor: COLORS[index] }}
                />
                <Text as="span" className="whitespace-nowrap text-text-muted">
                  {item.name}
                </Text>
              </Flex>
              <Text as="p" className="ms-[26px] font-medium text-text-primary">
                {toFa(parseFloat(calculatePercentage(item.value, valueSum)))}%
              </Text>
            </Box>
          ))}
      </Flex>
    </WidgetCard>
  );
}
