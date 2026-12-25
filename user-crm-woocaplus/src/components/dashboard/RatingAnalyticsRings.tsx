"use client";

import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

const counts = { star5: 8530, star4: 6304, star3: 2723 };
const total = counts.star5 + counts.star4 + counts.star3;

const pct = {
  star5: (counts.star5 / total) * 100,
  star4: (counts.star4 / total) * 100,
  star3: (counts.star3 / total) * 100,
};

export default function RatingAnalyticsRings() {
  return (
    <div className="rounded-xl border border-border-base bg-bg-panel-alt p-4 lg:h-121 shadow-sm">
      <div className="mb-3 text-sm font-semibold text-text-primary">
        تحلیل امتیازدهی
      </div>

      <div className="grid items-center gap-4 md:grid-cols-2">
        <div className="order-2 space-y-5 md:order-1">
          {[
            { label: "ستاره ۵", value: counts.star5, color: "#24543e" }, 
            { label: "ستاره ۴", value: counts.star4, color: "#e3d46f" },
            { label: "ستاره ۳", value: counts.star3, color: "#fdb913" },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-text-muted">
                <span>{row.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-text-primary">
                  +{row.value.toLocaleString("fa-IR")}
                </span>
                <span
                  className="inline-block size-2.5 rounded-full"
                  style={{ background: row.color }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="order-1 md:order-2">
          <div className="relative h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[{ name: "t", value: 100 }]}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={90}
                  outerRadius={110}
                  stroke="none"
                >
                  <Cell fill="rgba(148,163,184,0.2)" />
                </Pie>
                <Pie
                  data={[{ name: "s5", value: pct.star5 }]}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={90}
                  outerRadius={110}
                  stroke="none"
                >
                  <Cell fill="#24543e" />
                </Pie>

                <Pie
                  data={[{ name: "t", value: 100 }]}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={64}
                  outerRadius={84}
                  stroke="none"
                >
                  <Cell fill="rgba(148,163,184,0.2)" />
                </Pie>
                <Pie
                  data={[{ name: "s4", value: pct.star4 }]}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={64}
                  outerRadius={84}
                  stroke="none"
                >
                  <Cell fill="#e3d46f" />
                </Pie>

                <Pie
                  data={[{ name: "t", value: 100 }]}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={40}
                  outerRadius={58}
                  stroke="none"
                >
                  <Cell fill="rgba(148,163,184,0.2)" />
                </Pie>
                <Pie
                  data={[{ name: "s3", value: pct.star3 }]}
                  dataKey="value"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={40}
                  outerRadius={58}
                  stroke="none"
                >
                  <Cell fill="#fdb913" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="size-28 rounded-full bg-bg-header-alt" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
