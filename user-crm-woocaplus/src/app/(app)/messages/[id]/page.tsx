"use client";

import React, { use } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Clock, User, Mail, Trash2 } from "lucide-react";
import { Avatar } from "rizzui";
import { messagesData } from "@/data/messages";

type Props = {
  params: Promise<{ id: string }>;
};

const toFa = (n: number) => n.toLocaleString("fa-IR");

export default function MessageDetailsPage({ params }: Props) {
  const { id } = use(params);
  const message = messagesData.find((m) => m.id === id);

  if (!message) {
    notFound();
  }

  const formatDateTime = (hoursAgo: number) => {
    const date = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
    const parts = new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const year = parts.find((p) => p.type === "year")?.value;
    const month = parts.find((p) => p.type === "month")?.value;
    const day = parts.find((p) => p.type === "day")?.value;
    const hour = parts.find((p) => p.type === "hour")?.value;
    const minute = parts.find((p) => p.type === "minute")?.value;

    return `${year}/${month}/${day} - ${hour}:${minute}`;
  };

  const handleDelete = () => {
    if (confirm("آیا از حذف این پیام اطمینان دارید؟")) {
      console.log("Delete message:", id);
    }
  };

  return (
    <main className="min-h-screen bg-bg-page p-4 sm:p-6">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/messages"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-base bg-bg-panel text-text-secondary transition-colors hover:border-brand hover:text-brand"
            >
              <ArrowRight size={20} />
            </Link>
            <h1 className="text-lg font-bold text-text-primary">جزئیات پیام</h1>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border-base bg-bg-panel shadow-sm">
          <div className="border-b border-border-base bg-bg-panel-alt px-6 py-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <Avatar
                  src={message.avatar}
                  name={message.name}
                  className="h-14 w-14 rounded-full ring-2 ring-brand/20"
                />
                <div className="flex-1">
                  <h2 className="mb-1 text-lg font-bold text-text-primary">
                    {message.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-text-muted">
                    <div className="flex items-center gap-1.5">
                      <User size={14} />
                      <span>کاربر سیستم</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Mail size={14} />
                      <span>پیام دریافتی</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-2 rounded-lg border border-border-base bg-bg-panel px-3 py-1.5 text-xs text-text-muted">
                  <Clock size={14} />
                  <span>{formatDateTime(message.sendTime)}</span>
                </div>
                {message.unRead ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                    خوانده نشده
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-text-muted/40 bg-text-muted/10 px-2.5 py-1 text-xs font-medium text-text-muted">
                    <span className="h-1.5 w-1.5 rounded-full bg-text-muted" />
                    خوانده شده
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="px-6 py-8">
            <div className="mb-6 rounded-xl border border-border-base bg-bg-page p-4">
              <h3 className="mb-2 text-sm font-semibold text-text-secondary">
                موضوع پیام
              </h3>
              <p className="text-base font-medium text-text-primary">
                {message.message}
              </p>
            </div>

            <div className="min-h-[300px]">
              <h3 className="mb-4 text-sm font-semibold text-text-secondary">
                متن کامل پیام
              </h3>
              <div className="prose prose-sm max-w-none whitespace-pre-wrap text-right leading-8 text-text-primary">
                {message.fullBody}
              </div>
            </div>
          </div>

          <div className="border-t border-border-base bg-bg-panel-alt px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-sm text-text-muted">
                این پیام{" "}
                {message.sendTime < 24
                  ? `${toFa(message.sendTime)} ساعت`
                  : `${toFa(Math.floor(message.sendTime / 24))} روز`}{" "}
                پیش دریافت شده است
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
