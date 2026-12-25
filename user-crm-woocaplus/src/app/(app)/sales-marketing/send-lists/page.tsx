// app/sales-marketing/send-lists/page.tsx
"use client";

import Button from "@/components/ui/Button";
import { useState, useCallback, useMemo, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import {
  Send,
  Users,
  Phone,
  MessageSquareText,
  CheckCircle2,
  XCircle,
  Eye,
  ChevronLeft,
  ChevronRight,
  Search,
  RefreshCw,
  Bold,
  Italic,
  User,
  Hash,
} from "lucide-react";
import InputField from "@/components/ui/InputField";
import CustomDropdown from "@/components/ui/CustomDropdown";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import { JalaliDateTimePicker } from "@/components/ui/JalaliDateTimePicker";
import {
  recipientOptions,
  statusFilterOptions,
  type SendListItem,
} from "@/data/sendListsData";
import { clubApi } from "@/lib/club-api";

const StatusBadge = ({ status }: { status: SendListItem["status"] }) => {
  const config = {
    sent: {
      label: "ارسال شده",
      bg: "bg-[#10b981]/10",
      text: "text-[#10b981]",
      icon: CheckCircle2,
    },
    pending: {
      label: "در انتظار",
      bg: "bg-[#f59e0b]/10",
      text: "text-[#f59e0b]",
      icon: XCircle,
    },
    failed: {
      label: "ناموفق",
      bg: "bg-[#ef4444]/10",
      text: "text-[#ef4444]",
      icon: XCircle,
    },
    scheduled: {
      label: "زمانبندی شده",
      bg: "bg-[#3b82f6]/10",
      text: "text-[#3b82f6]",
      icon: CheckCircle2,
    },
  };

  const { label, bg, text, icon: Icon } = config[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${bg} ${text}`}
    >
      <Icon size={12} />
      {label}
    </span>
  );
};

const TextEditor = ({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) => {
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);

  const insertText = useCallback(
    (text: string) => {
      const textarea = document.querySelector("textarea");
      if (textarea) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const newValue =
          value.substring(0, start) + text + value.substring(end);
        onChange(newValue);
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(start + text.length, start + text.length);
        }, 0);
      } else {
        onChange(value + text);
      }
    },
    [value, onChange],
  );

  return (
    <div className="flex flex-col gap-2">
      <label className="px-1 text-[13px] font-medium text-text-primary">
        متن پیام
        <span className="mr-1 text-[#ef4444]">*</span>
      </label>
      <div className="overflow-hidden rounded-2xl border border-border-base bg-bg-panel transition-all focus-within:border-[#24543e] focus-within:ring-4 focus-within:ring-[#24543e]/10">
        <div className="flex items-center gap-2 border-b border-border-base bg-bg-panel-hard px-4 py-2.5">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              onClick={() => setIsBold(!isBold)}
              title="Bold"
              variant={isBold ? "primary" : "ghost"}
              size="icon"
              hideIcon
              className="h-8 w-8"
            >
              <Bold size={16} />
            </Button>
            <Button
              type="button"
              onClick={() => setIsItalic(!isItalic)}
              title="Italic"
              variant={isItalic ? "primary" : "ghost"}
              size="icon"
              hideIcon
              className="h-8 w-8"
            >
              <Italic size={16} />
            </Button>
          </div>

          <div className="mx-1 h-6 w-px bg-border-base" />

          <div className="flex items-center gap-1">
            <Button type="button" onClick={() => insertText("{name}")} title="درج نام مشتری" variant="secondary" size="sm" hideIcon className="flex items-center gap-1.5 px-2.5 py-1.5">
              <User size={14} />
              نام
            </Button>
            <Button type="button" onClick={() => insertText("{mobile}")} title="درج موبایل" variant="secondary" size="sm" hideIcon className="flex items-center gap-1.5 px-2.5 py-1.5">
              <Phone size={14} />
              موبایل
            </Button>
            <Button type="button" onClick={() => insertText("{score}")} title="درج امتیاز" variant="secondary" size="sm" hideIcon className="flex items-center gap-1.5 px-2.5 py-1.5">
              <Hash size={14} />
              امتیاز
            </Button>
          </div>

          <div className="mr-auto flex items-center gap-2 text-xs text-text-muted">
            <span>{value.length.toLocaleString("fa-IR")} کاراکتر</span>
          </div>
        </div>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={6}
          className="w-full resize-none bg-transparent px-4 py-3 text-[14px] leading-relaxed text-text-primary outline-none placeholder:text-text-subtle"
          style={{
            fontWeight: isBold ? "bold" : "normal",
            fontStyle: isItalic ? "italic" : "normal",
          }}
        />
      </div>
      <div className="rounded-xl border border-border-base bg-bg-panel-hard px-4 py-3">
        <p className="mb-2 text-xs font-medium text-text-secondary">
          پترن‌های قابل استفاده:
        </p>
        <div className="flex flex-wrap gap-2">
          <code className="rounded-lg bg-bg-panel px-2 py-1 text-xs font-mono text-[#24543e]">
            {"{name}"}
          </code>
          <span className="text-xs text-text-muted">نام مشتری</span>
          <span className="text-text-muted">•</span>
          <code className="rounded-lg bg-bg-panel px-2 py-1 text-xs font-mono text-[#24543e]">
            {"{mobile}"}
          </code>
          <span className="text-xs text-text-muted">شماره موبایل</span>
          <span className="text-text-muted">•</span>
          <code className="rounded-lg bg-bg-panel px-2 py-1 text-xs font-mono text-[#24543e]">
            {"{score}"}
          </code>
          <span className="text-xs text-text-muted">امتیاز</span>
        </div>
      </div>
    </div>
  );
};

export default function SendListsPage() {
  const [campaigns, setCampaigns] = useState<SendListItem[]>([]);
  const [senderNumber, setSenderNumber] = useState("400141");
  const [recipient, setRecipient] = useState("");
  const [messageText, setMessageText] = useState("");
  const [scheduledDateTime, setScheduledDateTime] = useState("");
  const [sendNow, setSendNow] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    clubApi.messageCampaigns().then((raw) => { const rows = raw as any[]; setCampaigns((rows || []).map((c) => ({
      id: String(c.id), senderNumber: "400141", recipientGroup: c.audienceFilter?.tier || "همه مشتریان",
      messagePreview: c.body || "", scheduledDate: c.scheduledAt || "", scheduledTime: "",
      status: c.status === "queued" ? "pending" : (c.status || "pending"), sentCount: c.sentCount || 0,
      totalCount: c.recipientCount || 0, createdAt: c.createdAt || "",
    }))); }).catch(() => setCampaigns([]));
  }, []);

  const filteredData = useMemo(() => {
    return campaigns.filter((item) => {
      const matchesSearch =
        item.messagePreview.includes(searchQuery) ||
        item.senderNumber.includes(searchQuery) ||
        item.recipientGroup.includes(searchQuery);
      const matchesStatus = !statusFilter || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [campaigns, searchQuery, statusFilter]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  useMemo(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await clubApi.createMessageDraft({ title: `ارسال ${new Date().toLocaleDateString('fa-IR')}`, body: messageText,
      audienceFilter: { segment: recipient || 'all' }, scheduledAt: sendNow ? undefined : scheduledDateTime,
      idempotencyKey: `send-list-${Date.now()}` });
    const rows = (await clubApi.messageCampaigns()) as any[];
    setCampaigns((rows || []).map((c) => ({ id: String(c.id), senderNumber: "400141", recipientGroup: c.audienceFilter?.segment || "همه مشتریان", messagePreview: c.body || "", scheduledDate: c.scheduledAt || "", scheduledTime: "", status: c.status || "draft", sentCount: c.sentCount || 0, totalCount: c.recipientCount || 0, createdAt: c.createdAt || "" })));
    setMessageText("");
    setScheduledDateTime("");
    setSendNow(false);
  };

  const isFormValid =
    senderNumber &&
    recipient &&
    messageText.trim() &&
    (sendNow || scheduledDateTime);

  return (
    <div className="min-h-screen bg-bg-page p-4 lg:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader
          title="ساخت لیست ارسال"
          subtitle="پیام‌های گروهی خود را به مشتریان ارسال کنید"
        />

        <div className="rounded-3xl border border-border-base bg-bg-panel p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <InputField
                label="شماره فرستنده"
                required
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
                placeholder="مثال: 400141"
              />
              <CustomDropdown
                label="گیرنده"
                required
                placeholder="انتخاب گروه گیرندگان"
                options={recipientOptions}
                value={recipient}
                onChange={setRecipient}
              />
            </div>

            <TextEditor
              value={messageText}
              onChange={setMessageText}
              placeholder="متن پیام خود را اینجا بنویسید..."
            />

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="px-1 text-[13px] font-medium text-text-primary">
                  زمانبندی ارسال
                </label>
                <CustomCheckbox
                  label="ارسال فوری"
                  checked={sendNow}
                  onChange={setSendNow}
                />
              </div>

              {!sendNow && (
                <JalaliDateTimePicker
                  value={scheduledDateTime}
                  onChange={setScheduledDateTime}
                  placeholder="انتخاب تاریخ و ساعت ارسال"
                  label="تاریخ و ساعت ارسال"
                  required={!sendNow}
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-4 border-t border-border-base pt-6">
              <Button type="submit" disabled={!isFormValid} variant="primary" size="lg" hideIcon className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5">
                <Send size={19} strokeWidth={2.5} />
                <span>{sendNow ? "ثبت و ارسال فوری" : "ثبت و ارسال"}</span>
              </Button>
            </div>
          </form>
        </div>

        <div className="rounded-3xl border border-border-base bg-bg-panel shadow-sm">
          <div className="flex flex-col gap-4 border-b border-border-base p-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-bold text-text-primary">
                تاریخچه ارسال‌ها
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                لیست تمام پیام‌های ارسال شده و زمانبندی شده
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-96">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو در پیام‌ها، شماره فرستنده یا گیرندگان..."
                  className="h-12 w-full rounded-2xl border border-border-base bg-bg-panel-hard pr-4 pl-12 text-[14px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-[#24543e] focus:ring-4 focus:ring-[#24543e]/10"
                />
                <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">
                  <Search size={19} className="text-text-muted" />
                </div>
              </div>
              <div className="w-full sm:w-52">
                <CustomDropdown
                  placeholder="فیلتر وضعیت"
                  options={statusFilterOptions}
                  value={statusFilter}
                  onChange={setStatusFilter}
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="border-b border-border-row bg-bg-panel-hard">
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    شماره فرستنده
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    گیرندگان
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    پیش‌نمایش پیام
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    زمان ارسال
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    وضعیت
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    تعداد ارسال
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    عملیات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-row">
                {paginatedData.length > 0 ? (
                  paginatedData.map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-bg-panel-alt"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#24543e]/10">
                            <Phone size={16} className="text-[#24543e]" />
                          </div>
                          <span className="text-sm font-medium text-text-primary">
                            {item.senderNumber}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Users size={16} className="text-text-muted" />
                          <span className="text-sm text-text-primary">
                            {item.recipientGroup}
                          </span>
                        </div>
                      </td>
                      <td className="max-w-[250px] px-6 py-4">
                        <p className="truncate text-sm text-text-secondary">
                          {item.messagePreview}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-1">
                          <span className="text-sm font-medium text-text-primary">
                            {item.scheduledDate}
                          </span>
                          <span className="text-xs text-text-muted">
                            {item.scheduledTime}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-baseline gap-1">
                            <span className="text-sm font-semibold text-text-primary">
                              {item.sentCount.toLocaleString("fa-IR")}
                            </span>
                            <span className="text-xs text-text-muted">
                              از {item.totalCount.toLocaleString("fa-IR")}
                            </span>
                          </div>
                          {item.status === "sent" &&
                            item.sentCount === item.totalCount && (
                              <span className="text-xs text-[#10b981]">
                                ۱۰۰٪ موفق
                              </span>
                            )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-1">
                          <Button type="button" title="مشاهده جزئیات" variant="secondary" hideIcon className="p-2">
                            <Eye size={18} />
                          </Button>
                          {item.status === "scheduled" && (
                            <Button type="button" title="لغو ارسال" variant="ghost" hideIcon className="p-2" size="icon">
                              <XCircle size={18} />
                            </Button>
                          )}
                          {item.status === "failed" && (
                            <Button type="button" title="تلاش مجدد" variant="secondary" hideIcon className="p-2">
                              <RefreshCw size={18} />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-bg-panel-hard">
                          <MessageSquareText
                            size={32}
                            className="text-text-muted"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <p className="text-sm font-medium text-text-primary">
                            هیچ ارسالی یافت نشد
                          </p>
                          <p className="text-xs text-text-muted">
                            {searchQuery || statusFilter
                              ? "فیلتر خود را تغییر دهید"
                              : "اولین لیست ارسال خود را ایجاد کنید"}
                          </p>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filteredData.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-4 border-t border-border-base p-6 sm:flex-row">
              <p className="text-sm text-text-muted">
                نمایش{" "}
                <span className="font-medium text-text-primary">
                  {((currentPage - 1) * itemsPerPage + 1).toLocaleString(
                    "fa-IR",
                  )}
                </span>{" "}
                تا{" "}
                <span className="font-medium text-text-primary">
                  {Math.min(
                    currentPage * itemsPerPage,
                    filteredData.length,
                  ).toLocaleString("fa-IR")}
                </span>{" "}
                از{" "}
                <span className="font-medium text-text-primary">
                  {filteredData.length.toLocaleString("fa-IR")}
                </span>{" "}
                مورد
              </p>
              <div className="flex items-center gap-2">
                <Button type="button" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} title="صفحه قبل" variant="secondary" hideIcon className="flex h-10 w-10 items-center justify-center">
                  <ChevronRight size={18} />
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNumber: number;
                    if (totalPages <= 5) {
                      pageNumber = i + 1;
                    } else if (currentPage <= 3) {
                      pageNumber = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNumber = totalPages - 4 + i;
                    } else {
                      pageNumber = currentPage - 2 + i;
                    }

                    return (
                      <button key={pageNumber} type="button" onClick={() => setCurrentPage(pageNumber)} className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-medium transition-all ${ currentPage === pageNumber ? "bg-[#24543e] text-white shadow-[0_12px_30px_-18px_rgba(36,84,62,0.35)]" : "border border-border-base bg-bg-panel-hard text-text-secondary hover:border-[#24543e] hover:bg-[#24543e]/5 hover:text-[#24543e]" }`}>
                        {pageNumber.toLocaleString("fa-IR")}
                      </button>
                    );
                  })}
                </div>

                <Button type="button" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1)) } disabled={currentPage === totalPages} title="صفحه بعد" variant="secondary" hideIcon className="flex h-10 w-10 items-center justify-center">
                  <ChevronLeft size={18} />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
