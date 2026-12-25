"use client";
import Button from "@/components/ui/Button";

import React, { useMemo, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  Send,
  UserCircle2,
  ListFilter,
  AlertCircle,
  User,
  Shield,
  Clock,
  AlertTriangle,
  Timer,
  Zap,
  CheckCircle2,
  XCircle,
  Building2,
  Paperclip,
  X,
} from "lucide-react";

import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import Notification from "@/components/ui/Notification";
import { SkeletonList, SkeletonPage } from "@/components/ui/Skeleton";
import { THEME_COLORS } from "@/constants/themeColors";
import {
  ticketApi,
  DEPARTMENTS,
  type Ticket,
  type TicketReply,
  type Attachment,
} from "@/lib/support-api";
import { getProfile } from "@/lib/auth-api";

type TicketTab = "همه" | "باز" | "بسته";
type SortMode = "جدیدترین" | "قدیمی‌ترین" | "اولویت بالا";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const fmtDate = (iso?: string) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

// استخراج پیوست‌ها از پاسخ (بکند ممکن است attachment_urls یا attachments بدهد)
const replyAttachments = (r: TicketReply): Attachment[] =>
  r.attachment_urls ?? r.attachments ?? [];

const priorityOptions: DropdownOption[] = [
  { value: "همه", label: "اولویت: همه", icon: ListFilter },
  { value: "فوری", label: "فوری", icon: Zap },
  { value: "زیاد", label: "زیاد", icon: AlertCircle },
  { value: "متوسط", label: "متوسط", icon: AlertTriangle },
  { value: "کم", label: "کم", icon: CheckCircle2 },
];

const statusOptions: DropdownOption[] = [
  { value: "همه", label: "وضعیت: همه", icon: ListFilter },
  { value: "باز", label: "باز", icon: CheckCircle2 },
  { value: "بسته", label: "بسته", icon: XCircle },
  { value: "در حال بررسی", label: "در حال بررسی", icon: Clock },
];

const departmentOptions: DropdownOption[] = [
  { value: "همه", label: "دپارتمان: همه", icon: ListFilter },
  ...DEPARTMENTS.map((d) => ({ value: d, label: d, icon: Building2 })),
];

const sortOptions: DropdownOption[] = [
  { value: "جدیدترین", label: "جدیدترین", icon: Clock },
  { value: "قدیمی‌ترین", label: "قدیمی‌ترین", icon: Timer },
  { value: "اولویت بالا", label: "اولویت بالا", icon: AlertCircle },
];

const AttachmentList = ({ items }: { items: Attachment[] }) => {
  if (!items || items.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {items.map((a, i) => (
        <a
          key={i}
          href={a.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-base bg-bg-panel px-2.5 py-1 text-[12px] text-text-secondary transition-colors hover:bg-bg-brand-soft"
        >
          <Paperclip size={12} />
          <span className="max-w-[160px] truncate">{a.name}</span>
        </a>
      ))}
    </div>
  );
};

export default function SupportTicketsInboxPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("همه");
  const [tab, setTab] = useState<TicketTab>("همه");
  const [priorityFilter, setPriorityFilter] = useState<string>("همه");
  const [departmentFilter, setDepartmentFilter] = useState<string>("همه");
  const [sortMode, setSortMode] = useState<SortMode>("جدیدترین");
  const [reply, setReply] = useState("");
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const [replying, setReplying] = useState(false);
  const [replies, setReplies] = useState<TicketReply[]>([]);
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [userName, setUserName] = useState("کاربر");
  const [userEmail, setUserEmail] = useState<string>("");
  const [notif, setNotif] = useState<{
    show: boolean;
    title: string;
    message: string;
    type: "success" | "danger" | "warning" | "info";
  }>({ show: false, title: "", message: "", type: "success" });

  const showNotif = (
    title: string,
    message: string,
    type: "success" | "danger" | "warning" | "info" = "success"
  ) => setNotif({ show: true, title, message, type });

  // بارگذاری پروفایل کاربر و سپس تیکت‌های خودش
  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const user = await getProfile();
        const name =
          [user?.firstName, user?.familyName].filter(Boolean).join(" ").trim() ||
          user?.username ||
          "کاربر";
        const identifier = user?.email || user?.mobile || "";
        setUserName(name);
        setUserEmail(identifier);

        if (!identifier) {
          showNotif("اطلاعات کاربری یافت نشد", "لطفاً دوباره وارد شوید", "warning");
          return;
        }

        const res = await ticketApi.getByEmail(identifier);
        if (res.success && res.data) {
          setTickets(res.data);
          if (res.data.length > 0) setSelectedId(res.data[0].id);
        }
      } catch (err: any) {
        showNotif("خطا در بارگذاری", err?.message || "لطفاً دوباره تلاش کنید", "danger");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // بارگذاری پاسخ‌ها هنگام انتخاب تیکت
  const loadReplies = useCallback(async (ticketId: number) => {
    try {
      setRepliesLoading(true);
      const res = await ticketApi.getReplies(ticketId);
      if (res.success) setReplies(res.data);
    } catch {
      setReplies([]);
    } finally {
      setRepliesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) loadReplies(selectedId);
  }, [selectedId, loadReplies]);

  const selected = tickets.find((t) => t.id === selectedId) ?? tickets[0];

  const filtered = useMemo(() => {
    const result = tickets.filter((t) => {
      const byStatusFilter = statusFilter === "همه" ? true : t.status === statusFilter;
      const byTab =
        tab === "همه" ? true : tab === "باز" ? t.status === "باز" : t.status === "بسته";
      const byPriority = priorityFilter === "همه" ? true : t.priority === priorityFilter;
      const byDepartment =
        departmentFilter === "همه" ? true : t.department === departmentFilter;
      return byStatusFilter && byTab && byPriority && byDepartment;
    });

    if (sortMode === "جدیدترین") {
      result.sort((a, b) => new Date(b.opened_at).getTime() - new Date(a.opened_at).getTime());
    } else if (sortMode === "قدیمی‌ترین") {
      result.sort((a, b) => new Date(a.opened_at).getTime() - new Date(b.opened_at).getTime());
    } else if (sortMode === "اولویت بالا") {
      const pMap: Record<string, number> = { فوری: 4, زیاد: 3, متوسط: 2, کم: 1 };
      result.sort((a, b) => (pMap[b.priority] ?? 0) - (pMap[a.priority] ?? 0));
    }

    return result;
  }, [statusFilter, tab, priorityFilter, departmentFilter, sortMode, tickets]);

  const ALLOWED_FILE_TYPES = ["image/jpeg", "image/png", "application/pdf"];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const valid = files.filter((f) => ALLOWED_FILE_TYPES.includes(f.type));

      if (valid.length < files.length) {
        showNotif(
          "فرمت نامعتبر",
          "فقط فایل‌های JPG، PNG و PDF قابل ارسال هستند",
          "danger",
        );
      }

      if (valid.length > 0) {
        setReplyFiles((prev) => [...prev, ...valid]);
      }
    }
    e.target.value = "";
  };

  const removeReplyFile = (index: number) => {
    setReplyFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const sendReply = async () => {
    if (!selectedId) return;
    if (!reply.trim()) {
      showNotif(
        "متن پاسخ الزامی است",
        "لطفاً متن پاسخ را وارد کنید؛ فقط ارسال فایل کافی نیست.",
        "warning",
      );
      return;
    }
    try {
      setReplying(true);
      const res = await ticketApi.sendReply(selectedId, reply.trim(), userName, replyFiles);
      if (res.success) {
        setReplies((prev) => [...prev, res.data]);
        setReply("");
        setReplyFiles([]);
        showNotif("پاسخ ارسال شد", "پاسخ شما با موفقیت ثبت شد", "success");
      }
    } catch (err: any) {
      showNotif("خطا در ارسال", err?.message || "لطفاً دوباره تلاش کنید", "danger");
    } finally {
      setReplying(false);
    }
  };

  if (loading) {
    return (
      <main className="p-4 sm:p-6" dir="rtl">
        <SkeletonPage showKpis={false} />
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      className="bg-bg-page p-4 text-[14px] text-text-primary sm:p-6"
    >
      <Notification
        show={notif.show}
        title={notif.title}
        message={notif.message}
        type={notif.type}
        onClose={() => setNotif((n) => ({ ...n, show: false }))}
      />

      <section className="overflow-visible rounded-2xl border border-border-base bg-bg-panel-alt shadow-sm text-text-primary">
        {/* Top header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-base px-5 py-4">
          <h1 className="text-lg font-bold text-text-primary">پنل تیکت‌ها</h1>
          <Button href="/support/new" variant="primary" icon={Plus}>
            ایجاد تیکت
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border-row px-5 py-3">
          {(
            [
              { key: "همه" as TicketTab, label: "همه", count: tickets.length },
              { key: "باز" as TicketTab, label: "باز", count: tickets.filter((t) => t.status === "باز").length },
              { key: "بسته" as TicketTab, label: "بسته", count: tickets.filter((t) => t.status === "بسته").length },
            ]
          ).map((item) => {
            const isActive = tab === item.key;
            return (
              <Button key={item.key} onClick={() => setTab(item.key)} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] transition-colors ${ isActive ? "bg-bg-panel-hard text-text-primary" : "bg-bg-header-alt text-text-secondary hover:bg-bg-brand-soft" }`} style={isActive ? { color: THEME_COLORS.brand800 } : undefined} variant="secondary" hideIcon>
                <span className="rounded-full px-1.5 py-0.5 text-[11px] bg-bg-panel text-text-secondary">
                  {toFa(item.count)}
                </span>
                <span>{item.label}</span>
              </Button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-row px-5 py-3 text-[14px]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-44">
              <CustomDropdown
                options={departmentOptions}
                value={departmentFilter}
                onChange={(v) => setDepartmentFilter(v)}
                placeholder="دپارتمان"
              />
            </div>
            <div className="w-40">
              <CustomDropdown
                options={priorityOptions}
                value={priorityFilter}
                onChange={(v) => setPriorityFilter(v)}
                placeholder="اولویت"
              />
            </div>
            <div className="w-40">
              <CustomDropdown
                options={statusOptions}
                value={statusFilter}
                onChange={(v) => setStatusFilter(v)}
                placeholder="وضعیت"
              />
            </div>
          </div>
          <div className="w-44">
            <CustomDropdown
              options={sortOptions}
              value={sortMode}
              onChange={(v) => setSortMode(v as SortMode)}
              placeholder="مرتب‌سازی"
            />
          </div>
        </div>

        {/* Content */}
        <div className="grid grid-cols-1 gap-4 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,2fr)]">
          {/* Ticket list */}
          <aside className="flex h-[600px] flex-col overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt">
            <header className="border-b border-border-base bg-bg-header-alt px-4 py-3 text-[13px] font-medium text-text-secondary">
              لیست تیکت‌ها ({toFa(filtered.length)})
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
              {filtered.map((t) => {
                const active = t.id === selected?.id;
                return (
                  <Button key={t.id} type="button" onClick={() => setSelectedId(t.id)} className={`flex w-full flex-col items-stretch border-b px-4 py-3 text-right text-[13px] transition-all last:border-b-0 border-border-row ${ active ? "bg-bg-panel-hard border-l-4" : "border-l-4 border-l-transparent hover:bg-bg-brand-soft" }`} style={active ? { borderLeftColor: THEME_COLORS.brand800 } : undefined} variant="secondary" hideIcon>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-text-muted">
                      <span>{t.short_date || fmtDate(t.opened_at)}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-text-subtle">
                        <Building2 size={12} />
                        <span>{t.department || "عمومی"}</span>
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span
                        className="truncate text-[14px] font-semibold text-text-primary"
                        style={active ? { color: THEME_COLORS.brand800 } : undefined}
                      >
                        {t.title}
                      </span>
                      <span
                        className={`rounded-xl px-3 py-1 text-[12px] font-medium ${
                          t.status === "باز"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                            : t.status === "در حال بررسی"
                            ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400"
                            : "bg-bg-header-alt text-text-secondary"
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>

                    <p className="mt-1 line-clamp-2 text-[12px] leading-5 text-text-secondary">
                      {t.snippet}
                    </p>
                  </Button>
                );
              })}

              {filtered.length === 0 && (
                <div className="px-4 py-6 text-center text-[13px] text-text-muted">
                  {tickets.length === 0
                    ? "هنوز تیکتی ثبت نشده است."
                    : "تیکتی مطابق فیلتر فعلی پیدا نشد."}
                </div>
              )}
            </div>
          </aside>

          {/* Ticket details */}
          <div className="flex h-[600px] flex-col overflow-hidden rounded-2xl border border-border-base bg-bg-panel-alt">
            {selected ? (
              <>
                {/* Header */}
                <div className="flex items-start justify-between border-b border-border-base bg-bg-header-alt px-5 py-4 text-[14px]">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-600 dark:border-blue-900/30 dark:bg-blue-900/20 dark:text-blue-400">
                        <Building2 size={11} />
                        {selected.department || "عمومی"}
                      </span>
                      <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-[11px] font-medium text-orange-600 dark:border-orange-900/30 dark:bg-orange-900/20 dark:text-orange-400">
                        {selected.tag}
                      </span>
                      <h2 className="text-lg font-bold text-text-primary">
                        {selected.title}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <UserCircle2 size={16} />
                        <span className="font-medium text-text-primary">{selected.customer_name}</span>
                      </span>
                      <span className="text-text-muted">•</span>
                      <span className="text-[12px]">{fmtDate(selected.opened_at)}</span>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl px-3 py-1 text-[12px] font-medium ${
                      selected.status === "باز"
                        ? "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                        : selected.status === "در حال بررسی"
                        ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400"
                        : "bg-bg-header-alt text-text-secondary"
                    }`}
                  >
                    {selected.status}
                  </div>
                </div>

                {/* Body */}
                <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4 text-[15px] leading-relaxed custom-scrollbar text-text-secondary">
                  {/* متن اصلی تیکت */}
                  <div className="mb-4 rounded-xl border border-border-base bg-bg-page p-4">
                    <p className="text-[13px] font-medium text-text-muted mb-2">پیام اولیه</p>
                    <p className="whitespace-pre-wrap break-words">{selected.body}</p>
                    <AttachmentList items={selected.attachments ?? []} />
                  </div>

                  {/* پاسخ‌ها */}
                  {repliesLoading ? (
                    <SkeletonList rows={3} />
                  ) : (
                    replies.map((r) => (
                      <div
                        key={r.id}
                        className={`mb-3 rounded-xl p-4 text-[14px] leading-relaxed ${
                          r.sender_type === "admin"
                            ? "border border-border-base bg-bg-header-alt"
                            : "border border-border-base bg-bg-page"
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between text-[12px] text-text-muted">
                          <span
                            className="inline-flex items-center gap-1.5 font-medium"
                            style={r.sender_type === "admin" ? { color: THEME_COLORS.brand800 } : undefined}
                          >
                            {r.sender_type === "admin" ? (
                              <Shield size={13} />
                            ) : (
                              <User size={13} />
                            )}
                            {r.sender_name}
                          </span>
                          <span>{fmtDate(r.created_at)}</span>
                        </div>
                        <p className="whitespace-pre-wrap break-words text-text-primary">{r.body}</p>
                        <AttachmentList items={replyAttachments(r)} />
                      </div>
                    ))
                  )}
                </div>

                {/* Reply box */}
                <div className="border-t border-border-base bg-bg-header-alt px-5 py-4">
                  <label className="block text-right text-sm font-medium text-text-secondary">
                    پاسخ سریع به این تیکت
                    <textarea
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      className="mt-2 min-h-[100px] w-full rounded-xl border border-border-base bg-bg-panel px-4 py-3 text-sm text-text-primary leading-relaxed outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/15"
                      placeholder="متن پاسخ را اینجا بنویس..."
                      disabled={selected.status === "بسته"}
                    />
                  </label>

                  {/* فایل‌های انتخاب‌شده برای پاسخ */}
                  {replyFiles.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {replyFiles.map((file, idx) => (
                        <li
                          key={idx}
                          className="flex items-center justify-between rounded-xl border border-border-base bg-bg-panel px-3 py-2 text-sm"
                        >
                          <span className="truncate text-text-secondary">{file.name}</span>
                          <Button type="button" onClick={() => removeReplyFile(idx)} aria-label="حذف فایل" variant="danger" size="icon" hideIcon className="p-1">
                            <X size={16} />
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <label
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border-base bg-bg-panel px-4 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-bg-brand-soft ${
                        selected.status === "بسته" ? "pointer-events-none opacity-50" : ""
                      }`}
                    >
                      <Paperclip size={16} />
                      <span>پیوست فایل</span>
                      <input
                        type="file"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                        accept=".jpg,.jpeg,.png,.pdf"
                        disabled={selected.status === "بسته"}
                      />
                    </label>

                    <Button
                      type="button"
                      onClick={sendReply}
                      disabled={replying || !reply.trim() || selected.status === "بسته"}
                      variant="submitted"
                      size="lg"
                      icon={Send}
                      loading={replying}
                      className="px-6"
                    >
                      {replying ? "در حال ارسال..." : "ارسال پاسخ"}
                    </Button>
                  </div>
                  {selected.status === "بسته" && (
                    <p className="mt-2 text-center text-[12px] text-text-muted">این تیکت بسته شده است و امکان پاسخ وجود ندارد.</p>
                  )}
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-text-muted">
                تیکتی انتخاب نشده است
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
