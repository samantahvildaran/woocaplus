"use client";
import Button from "@/components/ui/Button";

import React, { useState } from "react";
import { PencilLine } from "lucide-react";

type Gender = "مرد" | "زن" | "سایر" | undefined;

type Props = {
  customerId: string;
  fullName: string;
  nationalId?: string;
  birthDate?: string;
  gender?: Gender;
  mobile?: string;
  email?: string;
  address?: string;
  postalCode?: string;
};

type FormState = {
  fullName: string;
  nationalId: string;
  birthDate: string;
  gender: Gender;
  mobile: string;
  email: string;
  address: string;
  postalCode: string;
};

function FieldRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="mb-3 block text-right">
      <div className="mb-1 text-[13px] font-medium text-text-secondary">
        {label}
      </div>
      {children}
    </label>
  );
}

function Modal({
  open,
  onClose,
  title,
  children,
  onSubmit,
  submitText = "ثبت",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  onSubmit: () => Promise<void> | void;
  submitText?: string;
}) {
  if (!open) return null;

  const handleSubmit = async () => {
    await onSubmit();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay-bg backdrop-blur-sm"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-border-base bg-bg-panel-alt p-4 text-right text-[14px] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 text-[16px] font-semibold text-text-primary">
          {title}
        </div>
        <div className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
          {children}
        </div>
        <div className="mt-4 flex justify-end gap-3">
          <Button type="button" onClick={onClose} variant="secondary" hideIcon className="h-9 px-4">
            انصراف
          </Button>
          <Button type="button" onClick={handleSubmit} variant="primary" hideIcon className="h-9 px-4">
            {submitText}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function ProfileActions(props: Props) {
  const [view, setView] = useState<FormState>({
    fullName: props.fullName,
    nationalId: props.nationalId ?? "",
    birthDate: props.birthDate ?? "",
    gender: props.gender,
    mobile: props.mobile ?? "",
    email: props.email ?? "",
    address: props.address ?? "",
    postalCode: props.postalCode ?? "",
  });

  const [form, setForm] = useState<FormState>(view);
  const [open, setOpen] = useState(false);

  const onChange = (patch: Partial<FormState>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const save = async () => {
    await fetch(`/api/customers/${props.customerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    }).catch(() => {});
    setView(form);
  };

  return (
    <>
      <section className="mt-5 rounded-xl border border-border-base bg-bg-panel-alt shadow-sm">
        <header className="flex items-center justify-between border-b border-border-base bg-bg-header-alt px-5 py-3 text-[12px] font-medium text-text-secondary sm:text-[13px]">
          <span>اطلاعات پایه</span>
          <Button type="button" onClick={() => setOpen(true)} variant="primary" size="sm" hideIcon className="inline-flex items-center gap-1.5 px-3 py-1.5">
            <PencilLine size={14} />
            <span>ویرایش</span>
          </Button>
        </header>

        <div className="grid grid-cols-1 gap-4 px-5 py-5 text-[13px] sm:grid-cols-2 sm:text-[14px] lg:grid-cols-3">
          <div>
            <span className="text-text-muted">نام:</span>{" "}
            <span className="font-medium text-text-primary">
              {view.fullName || "—"}
            </span>
          </div>
          <div>
            <span className="text-text-muted">کد ملی:</span>{" "}
            <span className="font-medium text-text-primary">
              {view.nationalId || "—"}
            </span>
          </div>
          <div>
            <span className="text-text-muted">تاریخ تولد:</span>{" "}
            <span className="font-medium text-text-primary">
              {view.birthDate || "—"}
            </span>
          </div>
          <div>
            <span className="text-text-muted">جنسیت:</span>{" "}
            <span className="font-medium text-text-primary">
              {view.gender || "—"}
            </span>
          </div>
          <div>
            <span className="text-text-muted">موبایل:</span>{" "}
            <a
              className="font-medium text-info transition-colors hover:text-info/80"
              href={view.mobile ? `tel:${view.mobile}` : "#"}
            >
              {view.mobile || "—"}
            </a>
          </div>
          <div>
            <span className="text-text-muted">ایمیل:</span>{" "}
            <a
              className="font-medium text-info transition-colors hover:text-info/80"
              href={view.email ? `mailto:${view.email}` : "#"}
            >
              {view.email || "—"}
            </a>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <span className="text-text-muted">آدرس:</span>{" "}
            <span className="font-medium text-text-primary">
              {view.address || "—"}
            </span>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <span className="text-text-muted">کد پستی:</span>{" "}
            <span className="font-medium text-text-primary">
              {view.postalCode || "—"}
            </span>
          </div>
        </div>
      </section>

      <Modal
        open={open}
        onClose={() => {
          setForm(view);
          setOpen(false);
        }}
        title="ویرایش اطلاعات مشتری"
        onSubmit={save}
        submitText="ذخیره تغییرات"
      >
        <FieldRow label="نام و نام خانوادگی">
          <input
            value={form.fullName}
            onChange={(e) => onChange({ fullName: e.target.value })}
            className="h-9 w-full rounded-xl border border-border-base bg-bg-panel px-3 text-[13px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
        </FieldRow>

        <FieldRow label="کد ملی">
          <input
            value={form.nationalId}
            onChange={(e) => onChange({ nationalId: e.target.value })}
            className="h-9 w-full rounded-xl border border-border-base bg-bg-panel px-3 text-[13px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
        </FieldRow>

        <FieldRow label="تاریخ تولد (YYYY-MM-DD)">
          <input
            type="date"
            value={form.birthDate}
            onChange={(e) => onChange({ birthDate: e.target.value })}
            className="h-9 w-full rounded-xl border border-border-base bg-bg-panel px-3 text-[13px] text-text-primary outline-none transition-all focus:border-brand focus:ring-4 focus:ring-brand/10 dark:[color-scheme:dark]"
          />
        </FieldRow>

        <FieldRow label="جنسیت">
          <select
            value={form.gender ?? ""}
            onChange={(e) =>
              onChange({
                gender: e.target.value ? (e.target.value as Gender) : undefined,
              })
            }
            className="h-9 w-full rounded-xl border border-border-base bg-bg-panel px-3 text-[13px] text-text-primary outline-none transition-all focus:border-brand focus:ring-4 focus:ring-brand/10"
          >
            {" "}
            <option value="مرد">مرد</option>
            <option value="زن">زن</option>
          </select>
        </FieldRow>

        <FieldRow label="موبایل">
          <input
            value={form.mobile}
            onChange={(e) => onChange({ mobile: e.target.value })}
            className="h-9 w-full rounded-xl border border-border-base bg-bg-panel px-3 text-[13px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
        </FieldRow>

        <FieldRow label="ایمیل">
          <input
            value={form.email}
            onChange={(e) => onChange({ email: e.target.value })}
            className="h-9 w-full rounded-xl border border-border-base bg-bg-panel px-3 text-[13px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
        </FieldRow>

        <FieldRow label="آدرس">
          <textarea
            value={form.address}
            onChange={(e) => onChange({ address: e.target.value })}
            className="min-h-[70px] w-full rounded-xl border border-border-base bg-bg-panel px-3 py-1.5 text-[13px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
        </FieldRow>

        <FieldRow label="کد پستی">
          <input
            value={form.postalCode}
            onChange={(e) => onChange({ postalCode: e.target.value })}
            className="h-9 w-full rounded-xl border border-border-base bg-bg-panel px-3 text-[13px] text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
          />
        </FieldRow>
      </Modal>
    </>
  );
}
