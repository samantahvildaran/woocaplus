"use client";
import Button from "@/components/ui/Button";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Calendar, Clock, Bell } from "lucide-react";
import { SkeletonPage } from "@/components/ui/Skeleton";
import { auth } from "@/lib/auth";

export default function NotificationDetailsPage() {
  const params = useParams();
  const id = params.id as string;
  const [notification, setNotification] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotification = async () => {
      try {
        const token = auth.getAccessToken();
        if (!token) return;

        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/plugin/notifications/${id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );
        if (res.ok) {
          const data = await res.json();
          setNotification(data);
        } else {
          setNotification(null);
        }
      } catch (error) {
        console.error("Error fetching notification:", error);
        setNotification(null);
      } finally {
        setLoading(false);
      }
    };

    fetchNotification();
  }, [id]);

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl p-4 sm:p-6" dir="rtl">
        <SkeletonPage showKpis={false} />
      </main>
    );
  }

  // اگر بک‌اند هنوز آماده نباشد، پیام مناسبی نمایش می‌دهیم
  if (!notification) {
    return (
      <main className="mx-auto max-w-3xl p-4 sm:p-6" dir="rtl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-base bg-bg-panel text-text-secondary transition-colors hover:border-brand hover:text-brand"
            >
              <ArrowRight size={20} />
            </Link>
            <h1 className="text-lg font-bold text-text-primary">
              جزئیات اعلان
            </h1>
          </div>
        </div>

        <div className="rounded-2xl border border-border-base bg-bg-panel p-8 text-center">
          <Bell size={48} className="mx-auto mb-4 text-text-muted" />
          <p className="text-sm font-semibold text-text-primary">به‌زودی</p>
          <p className="text-xs text-text-muted mt-2">
            سیستم اعلان‌ها به‌زودی فعال می‌شود.
          </p>
        </div>
      </main>
    );
  }

  // در آینده وقتی بک‌اند آماده شد، این بخش اجرا می‌شود
  const date = new Date(notification.sendTime);
  const formattedDate = date.toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const formattedTime = date.toLocaleTimeString("fa-IR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const Icon = Bell; // یا آیکون داینامیک از notification.icon

  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-6" dir="rtl">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-base bg-bg-panel text-text-secondary transition-colors hover:border-brand hover:text-brand"
          >
            <ArrowRight size={20} />
          </Link>
          <h1 className="text-lg font-bold text-text-primary">جزئیات اعلان</h1>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border-base bg-bg-panel shadow-sm">
        <div className="absolute top-0 right-0 h-1.5 w-full bg-brand/80" />

        <div className="p-6 sm:p-8">
          <div className="mb-6 flex flex-col items-center justify-center gap-4 text-center sm:flex-row sm:justify-start sm:text-right">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-bg-brand-soft text-brand shadow-sm">
              <Icon className="h-8 w-8" />
            </div>

            <div className="flex-1">
              <h2 className="text-xl font-extrabold text-text-primary mb-2">
                {notification.name}
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-text-muted sm:justify-start">
                <div className="flex items-center gap-1.5 bg-bg-panel-alt px-2.5 py-1 rounded-lg">
                  <Calendar size={14} />
                  <span>{formattedDate}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-bg-panel-alt px-2.5 py-1 rounded-lg">
                  <Clock size={14} />
                  <span>{formattedTime}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="h-px w-full bg-border-base mb-6" />

          <div className="rounded-xl border border-border-base bg-bg-panel-alt/30 p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-text-primary">
              <Bell size={16} className="text-brand" />
              متن کامل اعلان
            </h3>
            <p className="text-sm leading-7 text-text-secondary text-justify whitespace-pre-wrap">
              {notification.fullBody}
            </p>
          </div>
        </div>

        <div className="flex justify-end bg-bg-panel-alt px-6 py-4">
          <Button variant="secondary" size="lg" hideIcon className="px-6 py-2">
            متوجه شدم
          </Button>
        </div>
      </div>
    </main>
  );
}
