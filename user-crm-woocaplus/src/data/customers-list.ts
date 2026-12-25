// data/customers-list.ts
export type MemberLevel = "برنز" | "نقره" | "طلا" | "الماس";
export type MemberStatus = "فعال" | "غیرفعال" | "مسدود";

export type CustomerRow = {
  id: string;
  fullName: string;
  profileUrl: string;
  mobile?: string;
  email?: string;
  code: string;
  level: MemberLevel;
  totalPoints: number;
  usablePoints: number;
  lastPurchaseDate?: string;
  lastPurchaseAmount?: number;
  createdAt: string;
  status: MemberStatus;
};

export const customersAll: CustomerRow[] = [];

export type PurchaseRow = {
  id: string;
  date: string;
  channel: "آنلاین" | "POS";
  amount: number;
  earnedPoints: number;
  invoiceNo: string;
};

export type VoucherRow = {
  id: string;
  title: string;
  status: "فعال" | "استفاده‌شده" | "منقضی";
  gainedAt: string;
};

export type MessageRow = {
  id: string;
  via: "پیامک" | "ایمیل" | "چت";
  date: string;
  subject: string;
  answered: boolean;
};

export type FriendRow = { id: string; name: string; code: string };
export type NoteRow = {
  id: string;
  text: string;
  createdAt: string;
  author: string;
};

export type ActivityRow = {
  id: string;
  when: string;
  type: string;
  detail: string;
};

export type CustomerProfile = {
  id: string;
  fullName: string;
  avatarUrl?: string;
  nationalId?: string;
  birthDate?: string;
  gender?: "مرد" | "زن" | "سایر";
  mobile?: string;
  email?: string;
  address?: string;
  postalCode?: string;
  customerCode: string;
  level: MemberLevel;
  totalPoints: number;
  usablePoints: number;
  purchases: PurchaseRow[];
  vouchers: VoucherRow[];
  messages: MessageRow[];
  friends: FriendRow[];
  notes: NoteRow[];
  createdAt: string;
  lastPurchaseAt?: string;
};

export const customerProfiles: CustomerProfile[] = [];
