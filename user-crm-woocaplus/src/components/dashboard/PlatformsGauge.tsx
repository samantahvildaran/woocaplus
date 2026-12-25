"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { SkeletonWidget } from "@/components/ui/Skeleton";

const GaugeComponent = dynamic(() => import("react-gauge-component"), {
  ssr: false,
  loading: () => <SkeletonWidget className="min-h-[300px]" />,
});

interface PlatformsGaugeProps {
  /** درصد عملکرد فروش — فرمول: (completed+processing)/totalOrders×100 */
  value: number;
}

export default function PlatformsGauge({ value }: PlatformsGaugeProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const getStatus = (val: number): string => {
    if (val < 20) return "ضعیف";
    if (val < 40) return "متوسط";
    if (val < 60) return "خوب";
    if (val < 80) return "خیلی خوب";
    return "عالی";
  };

  if (!mounted) {
    return (
      <div className="rounded-2xl border border-border-base bg-bg-panel-alt p-6 shadow-sm">
        <div className="mb-6 text-center text-lg font-extrabold text-text-primary">
          میزان عملکرد فروش
        </div>
        <SkeletonWidget className="min-h-[280px]" />
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-col rounded-2xl border border-border-base bg-bg-panel-alt p-6 shadow-sm transition-shadow hover:shadow-md hover:shadow-brand/20">
      <div className="mb-6 text-center text-lg font-semibold text-text-primary">
        میزان عملکرد فروش
      </div>

      <div className="relative flex flex-1 items-center justify-center">
        <div className="relative w-full max-w-[350px] text-text-primary">
          <GaugeComponent
            id="sales-gauge"
            type="semicircle"
            value={value}
            minValue={0}
            maxValue={100}
            arc={{
              width: 0.15,
              padding: 0.02,
              cornerRadius: 1,
              subArcs: [
                { limit: 20, color: "#ef4444" },
                { limit: 40, color: "#f97316" },
                { limit: 60, color: "#fdb913" },
                { limit: 80, color: "#4ade80" },
                { color: "#24543e" },
              ],
            }}
            pointer={{
              color: "#0f172a",
              length: 0.6,
              width: 8,
              elastic: true,
            }}
            labels={{
              valueLabel: {
                formatTextValue: (val: string) => `${val}%`,
                style: {
                  fontSize: "34px",
                  fontWeight: "900",
                  fill: "currentColor",
                },
              },
              tickLabels: {
                type: "outer",
                hideMinMax: true,
              },
            }}
          />

          <div className="pointer-events-none absolute inset-0 select-none">
            <span className="absolute left-[10%] top-[65%] -translate-x-1/2 text-[10px] text-text-muted">
              ضعیف
            </span>
            <span className="absolute left-[24%] top-[25%] -translate-x-1/2 text-[10px] text-text-muted">
              متوسط
            </span>
            <span className="absolute left-1/2 top-[5%] -translate-x-1/2 text-[10px] text-text-muted">
              خوب
            </span>
            <span className="absolute right-[24%] top-[25%] translate-x-1/2 text-[10px] text-text-muted">
              خیلی خوب
            </span>
            <span className="absolute right-[10%] top-[65%] translate-x-1/2 text-[10px] text-text-muted">
              عالی
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-center gap-2 text-xs">
        <span className="font-medium text-text-secondary">وضعیت کلی:</span>
        <span
          className={`font-bold ${
            value < 40
              ? "text-danger"
              : value < 60
              ? "text-warn"
              : "text-success"
          }`}
        >
          {getStatus(value)}
        </span>
      </div>
    </div>
  );
}
