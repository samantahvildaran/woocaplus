"use client";

import Link from "next/link";
import { Avatar, Popover, Text, Title } from "rizzui";
import { Mail, MessageSquare } from "lucide-react";
import { SkeletonList } from "@/components/ui/Skeleton";
import { useState, useEffect } from "react";
import { auth } from "@/lib/auth";

type MessagesMenuProps = {
  unreadCount?: number;
};

function formatRelative(dateStr: string | null | undefined) {
  if (!dateStr) return "—";
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return diffMinutes <= 0
        ? "لحظاتی پیش"
        : `${diffMinutes.toLocaleString("fa-IR")} دقیقه پیش`;
    }
    if (diffHours < 24) return `${diffHours.toLocaleString("fa-IR")} ساعت پیش`;
    const days = Math.floor(diffHours / 24);
    return `${days.toLocaleString("fa-IR")} روز پیش`;
  } catch {
    return "—";
  }
}

export default function MessagesMenu({ unreadCount }: MessagesMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [computedUnread, setComputedUnread] = useState(unreadCount || 0);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const token = auth.getAccessToken();
      if (!token) return;
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/plugin/notifications`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (res.ok) {
        const data = await res.json();
        const list = data.data || data || [];
        setNotifications(list);
        const unread = list.filter((item: any) => !item.read).length;
        setComputedUnread(unread);
      } else {
        setNotifications([]);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && notifications.length === 0) {
      fetchNotifications();
    }
  }, [isOpen]);

  return (
    <Popover placement="bottom-end" isOpen={isOpen} setIsOpen={setIsOpen}>
      <Popover.Trigger>
        <button
          type="button"
          aria-label="پیام‌ها"
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border-base bg-bg-panel text-text-muted shadow-sm transition-all hover:border-border-hover hover:text-text-primary hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Mail size={18} />
          {computedUnread > 0 && (
            <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-bg-panel" />
          )}
        </button>
      </Popover.Trigger>

      <Popover.Content className="z-50 border-0 bg-transparent p-0">
        <div className="w-[300px] overflow-hidden rounded-2xl border border-border-base bg-bg-panel text-text-primary rtl:text-right shadow-lg">
          <div className="mb-1 flex items-center justify-between px-4 pb-2 pt-3">
            <Title as="h6" className="text-sm font-semibold">
              پیام‌ها
            </Title>
            <Link
              href="/messages"
              onClick={() => setIsOpen(false)}
              className="text-xs text-text-muted hover:text-text-primary hover:underline transition-colors"
            >
              مشاهده همه
            </Link>
          </div>

          <div className="h-px bg-border-base" />

          <div
            className="custom-scrollbar max-h-[380px] overflow-y-auto scroll-smooth py-1"
            style={{ direction: "ltr" }}
          >
            {loading ? (
              <div className="px-3 py-2">
                <SkeletonList rows={3} />
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <MessageSquare
                  size={32}
                  className="mx-auto mb-2 text-text-muted"
                />
                <p className="text-xs font-semibold text-text-primary">
                  پیامی موجود نیست
                </p>
                <p className="text-[10px] text-text-muted mt-1">
                  پیام‌ها و اعلان‌های مدیریت در اینجا نمایش داده می‌شود.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 ps-3" dir="rtl">
                {notifications.map((item: any) => (
                  <Link
                    key={item.id}
                    href={`/notifications/${item.id}`}
                    onClick={() => setIsOpen(false)}
                    className="group grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-2 rounded-xl px-2.5 py-2 pe-3 transition-all hover:bg-surface-hover"
                  >
                    <div className="flex items-center gap-1.5">
                      <Avatar
                        name={item.title || item.name || "اعلان"}
                        className="!h-8 !w-8 rounded-full ring-2 ring-bg-panel"
                      />
                    </div>
                    <div className="grid grid-cols-[minmax(0,1fr)] items-center">
                      <div className="w-full">
                        <Text className="mb-0.5 w-11/12 truncate text-xs font-medium">
                          {item.title || item.name}
                        </Text>
                        <div className="flex items-center justify-between">
                          <Text className="w-10/12 truncate pe-1.5 text-xs text-text-muted">
                            {item.message || item.body || ""}
                          </Text>
                          <Text className="whitespace-nowrap text-[10px] text-text-muted/80">
                            {formatRelative(item.sendTime || item.createdAt)}
                          </Text>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </Popover.Content>
    </Popover>
  );
}
