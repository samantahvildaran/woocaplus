// src/components/ui/ValidationError.tsx
"use client";

import Button from "@/components/ui/Button";
import { AlertCircle, X } from "lucide-react";
import { useState, useEffect } from "react";

export type ValidationErrorProps = {
  message: string;
  type?: "error" | "warning" | "info";
  show: boolean;
  onClose?: () => void;
  autoClose?: boolean;
  autoCloseDuration?: number;
  position?: "top" | "bottom" | "inline";
};

const ValidationError = ({
  message,
  type = "error",
  show,
  onClose,
  autoClose = false,
  autoCloseDuration = 5000,
  position = "top",
}: ValidationErrorProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (show) {
      setIsVisible(true);
      setProgress(100);

      if (autoClose) {
        const interval = setInterval(() => {
          setProgress((prev) => {
            if (prev <= 0) {
              clearInterval(interval);
              return 0;
            }
            return prev - 100 / (autoCloseDuration / 50);
          });
        }, 50);

        const timer = setTimeout(() => {
          setIsVisible(false);
          if (onClose) setTimeout(onClose, 300);
        }, autoCloseDuration);

        return () => {
          clearInterval(interval);
          clearTimeout(timer);
        };
      }
    } else {
      setIsVisible(false);
    }
  }, [show, autoClose, autoCloseDuration, onClose]);

  if (!show) return null;

  const typeStyles = {
    error: {
      bg: "bg-danger/10",
      border: "border-danger/20",
      icon: "text-danger",
      progress: "bg-danger",
      iconBg: "bg-danger/5",
      text: "text-danger",
    },
    warning: {
      bg: "bg-warn/10",
      border: "border-warn/20",
      icon: "text-warn",
      progress: "bg-warn",
      iconBg: "bg-warn/5",
      text: "text-warn",
    },
    info: {
      bg: "bg-info/10",
      border: "border-info/20",
      icon: "text-info",
      progress: "bg-info",
      iconBg: "bg-info/5",
      text: "text-info",
    },
  };

  const styles = typeStyles[type];

  const positionStyles = {
    top: "fixed top-4 left-1/2 -translate-x-1/2 z-50",
    bottom: "fixed bottom-4 left-1/2 -translate-x-1/2 z-50",
    inline: "relative",
  };

  const Content = () => (
    <div
      className={`${positionStyles[position]} w-full max-w-md transition-all duration-300 ${
        isVisible && position !== "inline"
          ? "translate-y-0 opacity-100"
          : "translate-y-2 opacity-0"
      }`}
    >
      <div
        className={`relative overflow-hidden rounded-2xl border ${styles.border} ${styles.bg} p-4 shadow-xl shadow-black/5 backdrop-blur-sm`}
      >
        {onClose && (
          <Button onClick={() => { setIsVisible(false); setTimeout(onClose, 300); }} variant="primary" size="icon" hideIcon className="absolute left-4 top-4 p-1">
            <X size={18} />
          </Button>
        )}

        <div className={`flex items-start gap-3 ${onClose ? "pr-8" : ""}`}>
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${styles.iconBg}`}
          >
            <AlertCircle size={24} className={styles.icon} />
          </div>

          <div className="flex-1">
            <h3 className={`mb-1 text-sm font-bold ${styles.text}`}>
              {type === "error" ? "خطا" : type === "warning" ? "هشدار" : "توجه"}
            </h3>
            <p className="text-sm text-text-primary">{message}</p>
          </div>
        </div>

        {autoClose && (
          <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-bg-page">
            <div
              className={`h-full rounded-full ${styles.progress} transition-all duration-50`}
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );

  if (position === "inline") {
    return <Content />;
  }

  return show ? <Content /> : null;
};

export default ValidationError;
