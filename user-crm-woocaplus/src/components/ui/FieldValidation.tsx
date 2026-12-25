// src/components/ui/FieldValidation.tsx
"use client";

import { AlertCircle } from "lucide-react";

export type FieldValidationProps = {
  message: string;
  show: boolean;
  type?: "error" | "warning" | "info";
};

const FieldValidation = ({
  message,
  show,
  type = "error",
}: FieldValidationProps) => {
  if (!show) return null;

  const typeStyles = {
    error: {
      bg: "bg-danger/5",
      border: "border-danger/20",
      icon: "text-danger",
      text: "text-danger",
    },
    warning: {
      bg: "bg-warn/5",
      border: "border-warn/20",
      icon: "text-warn",
      text: "text-warn",
    },
    info: {
      bg: "bg-info/5",
      border: "border-info/20",
      icon: "text-info",
      text: "text-info",
    },
  };

  const styles = typeStyles[type];

  return (
    <div
      className={`mt-2 flex items-start gap-2 rounded-xl border ${styles.border} ${styles.bg} p-3`}
    >
      <AlertCircle size={16} className={`mt-0.5 ${styles.icon}`} />
      <p className={`text-xs font-medium ${styles.text}`}>{message}</p>
    </div>
  );
};

export default FieldValidation;
