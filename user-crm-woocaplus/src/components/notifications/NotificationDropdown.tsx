"use client";

import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import Link from "next/link";
import { ReactElement, RefObject, useEffect, useState } from "react";
import { Popover, Title } from "rizzui";
import { auth } from "@/lib/auth";
import { SkeletonList } from "@/components/ui/Skeleton";
import { Bell } from "lucide-react";

dayjs.extend(relativeTime);

type NotificationDropdownProps = {
  children: ReactElement & { ref?: RefObject<any> };
};

function useMedia(query: string, initialState = false) {
  const [matches, setMatches] = useState(initialState);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(query);
    const handler = (event: MediaQueryListEvent) => setMatches(event.matches);
    setMatches(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [query]);

  return matches;
}

function formatRelative(date: string | number | Date) {
  try {
    return `${dayjs(date).fromNow(true)} پیش`;
  } catch {
    return "لحظاتی پیش";
  }
}

function NotificationsList({
  setIsOpen,
}: {
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const token = auth.getAccessToken();
        if (!token) return;
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/plugin/notifications`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (res.ok) {
          const data = await res.json();
          setNotifications(data.data || data || []);
        }
      } catch (error) {
        console.error("Error fetching notifications:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchNotifications();
  }, []);

  return (
    <div className="w-[300px] overflow-hidden rounded-2xl text-left rtl:text-right">
      <div className="mb-2 flex items-center justify-between bg-bg-panel px-5 pb-2 pt-3">
        <Title as="h6" className="text-sm font-semibold">
          اعلان‌ها
        </Title>
      </div>

      <div className="h-px w-full bg-border-base" />

      <div className="custom-scrollbar max-h-[380px] overflow-y-auto scroll-smooth bg-bg-panel py-1">
        {loading ? (
          <div className="px-3 py-2">
            <SkeletonList rows={3} />
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <Bell size={32} className="mx-auto mb-2 text-text-muted" />
            <p className="text-xs font-semibold text-text-primary">به‌زودی</p>
            <p className="text-[10px] text-text-muted mt-1">
              سیستم اعلان‌ها به‌زودی فعال می‌شود.
            </p>
          </div>
        ) : (
          <div className="relative grid cursor-pointer grid-cols-1 gap-1 ps-5">
            {notifications.map((item: any) => (
              <Link
                key={item.id}
                href={`/notifications/${item.id}`}
                onClick={() => setIsOpen(false)}
                dir="rtl"
                className="group flex flex-row-reverse items-center gap-2.5 rounded-xl px-2.5 py-2 pe-3 transition-all hover:bg-surface-hover"
              >
                <div className="min-w-0 flex-1 text-right leading-5">
                  <p className="truncate text-xs font-medium text-text-primary">
                    {item.name}
                  </p>
                  <p className="text-[10px] text-text-muted">
                    {formatRelative(item.sendTime || item.createdAt)}
                  </p>
                </div>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-text-muted transition-all group-hover:bg-bg-panel group-hover:text-primary group-hover:shadow-sm [&>svg]:h-4 [&>svg]:w-4">
                  <Bell size={16} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="h-px w-full bg-border-base" />

      <Link
        href="/notifications"
        onClick={() => setIsOpen(false)}
        className="block bg-bg-panel px-5 pb-3 pt-2 text-center text-xs font-medium text-text-muted transition-colors hover:text-primary hover:underline"
      >
        مشاهده همه فعالیت‌ها
      </Link>
    </div>
  );
}

export default function NotificationDropdown({
  children,
}: NotificationDropdownProps) {
  const isMobile = useMedia("(max-width: 480px)", false);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Popover
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      placement={isMobile ? "bottom" : "bottom-end"}
    >
      <Popover.Trigger>{children}</Popover.Trigger>
      <Popover.Content className="z-[9999] border-0 bg-transparent p-0 shadow-none [&>svg]:hidden sm:[&>svg]:inline-flex">
        <div className="overflow-hidden rounded-2xl border border-border-base bg-bg-panel shadow-lg">
          <NotificationsList setIsOpen={setIsOpen} />
        </div>
      </Popover.Content>
    </Popover>
  );
}
