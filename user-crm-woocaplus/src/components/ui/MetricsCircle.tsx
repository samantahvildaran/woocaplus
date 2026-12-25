"use client";

import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";

export default function MetricsCircle({
  title,
  valueText,
  percent = 54,
  color = "#3b82f6",
  track = "#E8EEFC",
}: {
  title: string;
  valueText: string;
  percent?: number;
  color?: string;
  track?: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border-base bg-bg-panel p-4 shadow-sm">
      <div style={{ width: 56, height: 56 }}>
        <CircularProgressbar
          value={percent}
          text={`${Math.round(percent)}%`}
          strokeWidth={10}
          styles={buildStyles({
            textSize: "28px",
            pathColor: color,
            trailColor: track,
            textColor: "var(--token-text-primary)",
            pathTransitionDuration: 0.5,
          })}
        />
      </div>
      <div className="text-right">
        <div className="text-sm font-medium text-text-muted">{title}</div>
        <div className="mt-1 text-2xl font-bold text-text-primary">
          {valueText}
        </div>
      </div>
    </div>
  );
}
