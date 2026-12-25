// data/sendListsData.ts

export interface SendListItem {
  id: string;
  senderNumber: string;
  recipientGroup: string;
  messagePreview: string;
  scheduledDate: string;
  scheduledTime: string;
  status: "sent" | "pending" | "failed" | "scheduled";
  sentCount: number;
  totalCount: number;
  createdAt: string;
}

/** لیست‌های ارسال — بدون داده ساختگی */
export const mockSendLists: SendListItem[] = [];

export const recipientOptions = [
  { value: "all", label: "همه مشتریان" },
  { value: "active", label: "مشتریان فعال" },
  { value: "inactive", label: "مشتریان غیرفعال" },
  { value: "club", label: "فقط اعضای باشگاه" },
];

export const statusFilterOptions = [
  { value: "", label: "همه وضعیت‌ها" },
  { value: "sent", label: "ارسال شده" },
  { value: "scheduled", label: "زمانبندی شده" },
  { value: "pending", label: "در انتظار" },
  { value: "failed", label: "ناموفق" },
];
