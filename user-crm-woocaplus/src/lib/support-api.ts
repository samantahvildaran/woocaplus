// ارتباط با بکند CRM برای سیستم تیکت (بدون نیاز به احراز هویت)
const CRM_API = process.env.NEXT_PUBLIC_ADMIN_API_URL || "http://localhost:8000/api";

async function crmFetch<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${CRM_API}${endpoint}`, {
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Network error" }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export interface Attachment {
  name: string;
  url: string;
}

export interface TicketReply {
  id: number;
  ticket_id: number;
  sender_type: "admin" | "user";
  sender_name: string;
  body: string;
  attachments?: Attachment[];
  attachment_urls?: Attachment[];
  created_at: string;
}

export interface Ticket {
  id: number;
  title: string;
  customer_name: string;
  customer_email: string;
  tag: string;
  department: string;
  status: string;
  priority: string;
  channel: string;
  opened_at: string;
  short_date: string;
  snippet: string;
  body: string;
  assigned_to: string;
  attachments?: Attachment[];
}

// لیست دپارتمان‌های پشتیبانی (مشترک بین فرم و فیلتر)
export const DEPARTMENTS = [
  "فنی",
  "مالی",
  "فروش",
  "قبل از خرید",
  "پیگیری سفارش",
  "عمومی",
] as const;

export const ticketApi = {
  // لیست تیکت‌های یک کاربر بر اساس ایمیل (با فیلتر اختیاری دپارتمان)
  getByEmail: (email: string, filters?: { department?: string }) => {
    const params = new URLSearchParams({ email });
    if (filters?.department && filters.department !== "همه") {
      params.append("department", filters.department);
    }
    return crmFetch<{ success: boolean; data: Ticket[]; total: number }>(
      `/tickets/public?${params.toString()}`
    );
  },

  // ثبت تیکت جدید (با پشتیبانی از فایل)
  create: (data: {
    title: string;
    customer_name: string;
    customer_email: string;
    tag: string;
    department: string;
    priority: string;
    body: string;
    attachments?: File[];
  }) => {
    const formData = new FormData();
    formData.append("title", data.title);
    formData.append("customer_name", data.customer_name);
    formData.append("customer_email", data.customer_email);
    formData.append("tag", data.tag);
    formData.append("department", data.department);
    formData.append("priority", data.priority);
    formData.append("body", data.body);
    if (data.attachments) {
      data.attachments.forEach((file) => formData.append("attachments[]", file));
    }
    return fetch(`${CRM_API}/tickets/public`, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
    }).then(async (res) => {
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Network error" }));
        throw new Error(err.message || `HTTP ${res.status}`);
      }
      return res.json() as Promise<{ success: boolean; data: Ticket }>;
    });
  },

  // دریافت پاسخ‌های یک تیکت
  getReplies: (ticketId: number) =>
    crmFetch<{ success: boolean; data: TicketReply[] }>(
      `/tickets/public/${ticketId}/replies`
    ),

  // ارسال پاسخ روی تیکت (با پشتیبانی از فایل)
  sendReply: (
    ticketId: number,
    body: string,
    senderName: string,
    attachments?: File[]
  ) => {
    const formData = new FormData();
    formData.append("body", body);
    formData.append("sender_type", "user");
    formData.append("sender_name", senderName);
    if (attachments) {
      attachments.forEach((file) => formData.append("attachments[]", file));
    }
    return fetch(`${CRM_API}/tickets/public/${ticketId}/replies`, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
    }).then(async (res) => {
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Network error" }));
        const fieldError =
          err?.errors?.body?.[0] ||
          (err?.errors && typeof err.errors === "object"
            ? Object.values(err.errors).flat()?.[0]
            : null);
        throw new Error(
          (typeof fieldError === "string" && fieldError) ||
            err.message ||
            `HTTP ${res.status}`,
        );
      }
      return res.json() as Promise<{ success: boolean; data: TicketReply }>;
    });
  },
};
