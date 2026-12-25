// src/components/ui/SuccessNotification.tsx
"use client";

import { useEffect, useRef } from "react";
import { toast } from "@/components/ui/Toast";

export type SuccessNotificationProps = {
  title: string;
  message: string;
  show: boolean;
  onClose: () => void;
  duration?: number;
  type?: "success" | "info" | "warning" | "danger";
};

/**
 * Legacy API — routes into the shared Toast system.
 * Prefer `import { toast } from "@/components/ui/Toast"` in new code.
 */
const SuccessNotification = ({
  title,
  message,
  show,
  onClose,
  type = "success",
}: SuccessNotificationProps) => {
  const onCloseRef = useRef(onClose);
  const lastKey = useRef<string | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!show) {
      lastKey.current = null;
      return;
    }

    const key = `${type}|${title}|${message}`;
    if (lastKey.current === key) return;
    lastKey.current = key;

    if (type === "danger") toast.danger(title, message);
    else if (type === "warning") toast.warning(title, message);
    else if (type === "info") toast.info(title, message);
    else toast.success(title, message);

    onCloseRef.current();
  }, [show, title, message, type]);

  return null;
};

export default SuccessNotification;
