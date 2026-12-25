"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  Circle,
  Loader2,
  RefreshCcw,
  XCircle,
} from "lucide-react";
import Button from "@/components/ui/Button";

const toFa = (n: number | string) =>
  n.toString().replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[parseInt(d)]);

type TestId = "connection" | "verify" | "sync";

export type TestStatus = "idle" | "success" | "error" | "loading";

export interface TestItem {
  id: TestId;
  title: string;
  duration: number;
  description: string;
  status: TestStatus;
}

interface TestsListProps {
  tests: TestItem[];
  onRerun: () => void | Promise<void>;
}

export default function TestsList({ tests, onRerun }: TestsListProps) {
  const [openTest, setOpenTest] = useState<TestId | null>("connection");

  const isRunning = useMemo(
    () => tests.some((test) => test.status === "loading"),
    [tests],
  );

  return (
    <div className="overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt shadow-sm">
      <div className="flex items-center justify-between gap-4 border-b border-border-base bg-bg-header-alt px-6 py-4">
        <div>
          <h2 className="text-base font-bold text-text-primary">
            تست اتصال پنل با سایت
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            تست‌ها به‌ترتیب اجرا می‌شوند و هر مرحله بعد از مشخص‌شدن نتیجه مرحله
            قبل آغاز می‌شود.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            if (!isRunning) void onRerun();
          }}
          disabled={isRunning}
          variant="primary"
          size="sm"
          hideIcon
          className="flex shrink-0 items-center gap-1.5 px-3 py-1.5"
        >
          {isRunning ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <RefreshCcw size={14} />
          )}
          {isRunning ? "در حال اجرای تست‌ها" : "اجرای مجدد تست‌ها"}
        </Button>
      </div>

      <div className="divide-y divide-border-row">
        {tests.map((test) => {
          const isOpen = openTest === test.id;
          const isSuccess = test.status === "success";
          const isError = test.status === "error";
          const isLoading = test.status === "loading";
          const isIdle = test.status === "idle";

          return (
            <div key={test.id}>
              <Button
                type="button"
                onClick={() =>
                  setOpenTest((previous) =>
                    previous === test.id ? null : test.id,
                  )
                }
                className={`grid w-full grid-cols-[1fr_auto_auto_40px] items-center gap-4 px-6 py-4 text-right transition-all hover:bg-bg-brand-soft ${
                  isOpen ? "bg-bg-brand-soft/50" : ""
                }`}
                variant="secondary"
                hideIcon
              >
                <span className="truncate text-sm font-medium text-text-primary">
                  {test.title}
                </span>

                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-brand" />
                ) : (
                  <span className="font-mono text-xs text-text-muted">
                    {test.duration > 0 ? `${toFa(test.duration)}s` : "--"}
                  </span>
                )}

                <span
                  className={`inline-flex min-w-[86px] items-center justify-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                    isLoading
                      ? "border-warn/40 bg-warn/10 text-warn"
                      : isSuccess
                        ? "border-success/40 bg-success/10 text-success"
                        : isError
                          ? "border-danger/40 bg-danger/10 text-danger"
                          : "border-border-base bg-bg-panel text-text-muted"
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      در حال تست
                    </>
                  ) : isSuccess ? (
                    <>
                      <Check size={12} />
                      موفق
                    </>
                  ) : isError ? (
                    <>
                      <XCircle size={12} />
                      ناموفق
                    </>
                  ) : (
                    <>
                      <Circle size={10} />
                      تست نشده
                    </>
                  )}
                </span>

                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-text-muted transition-transform ${
                    isOpen ? "rotate-180 bg-bg-panel" : ""
                  }`}
                >
                  <ChevronDown size={16} />
                </span>
              </Button>

              {isOpen ? (
                <div className="bg-bg-panel px-6 py-4 text-xs leading-relaxed text-text-secondary">
                  {isLoading
                    ? test.description || "در حال تست..."
                    : isIdle
                      ? test.description || "این تست هنوز اجرا نشده است."
                      : test.description}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
