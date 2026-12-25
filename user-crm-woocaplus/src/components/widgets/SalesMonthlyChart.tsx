"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const faMonths = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const data = faMonths.map((m, i) => ({
  ماه: m,
  فروش_بازگشتی: 80 + ((i * 11) % 50),
  فروش_جدید: 60 + ((i * 7) % 40),
}));

export default function SalesMonthlyChart() {
  return (
    <div className="rounded-xl border border-border-base bg-bg-panel p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-text-primary">
          وضعیت فروش براساس ماه
        </h2>
        <span className="text-xs font-semibold text-success">+۳۲٪</span>
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              className="stroke-border-base"
            />
            <XAxis dataKey="ماه" tickMargin={8} className="text-text-muted" />
            <YAxis className="text-text-muted" />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--p-tooltip-bg)",
                border: "1px solid var(--token-border-base)",
                borderRadius: "0.75rem",
                color: "var(--token-text-primary)",
              }}
            />
            <Legend
              formatter={(value) =>
                value === "فروش_بازگشتی" ? "مشتریان بازگشتی" : "مشتریان جدید"
              }
            />
            <Line
              type="monotone"
              dataKey="فروش_بازگشتی"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={{ r: 4, fill: "#3b82f6" }}
            />
            <Line
              type="monotone"
              dataKey="فروش_جدید"
              stroke="#10b981"
              strokeWidth={2}
              dot={{ r: 4, fill: "#10b981" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
