// src/components/flash-offers/CreateOfferForm.tsx
"use client";

import Button from "@/components/ui/Button";
import { useState } from "react";
import {
  Package,
  DollarSign,
  Clock,
  FileText,
  Users,
  Link as LinkIcon,
  Send,
  RocketIcon,
} from "lucide-react";
import SuccessNotification from "@/components/ui/SuccessNotification";
import ValidationError from "@/components/ui/ValidationError";
import FieldValidation from "@/components/ui/FieldValidation";
import { type OfferDuration, type RecipientType } from "@/data/flashOffers";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const recipientOptions: { value: RecipientType; label: string }[] = [
  { value: "club", label: "اعضا باشگاه" },
  { value: "site", label: "اعضا سایت" },
  { value: "inactive", label: "مشتریان غیرفعال" },
  { value: "all", label: "ارسال به همه" },
];

export type CreateOfferFormProps = {
  onSubmit: (offerData: {
    productName: string;
    originalPrice: number;
    discountPrice: number;
    duration: OfferDuration;
    message: string;
    recipients: RecipientType[];
    productLink: string;
  }) => void;
  isSubmitting: boolean;
};

export default function CreateOfferForm({
  onSubmit,
  isSubmitting,
}: CreateOfferFormProps) {
  const [productName, setProductName] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [duration, setDuration] = useState<OfferDuration>("24");
  const [message, setMessage] = useState("");
  const [recipients, setRecipients] = useState<RecipientType[]>([]);
  const [productLink, setProductLink] = useState("");

  const [showSuccess, setShowSuccess] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [validationMessage, setValidationMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const showValidationError = (message: string) => {
    setValidationMessage(message);
    setShowValidation(true);
  };

  const isValidUrl = (url: string) => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    let isValid = true;

    setFieldErrors({});

    if (!productName.trim()) {
      errors.productName = "نام کالا الزامی است.";
      isValid = false;
    } else if (productName.trim().length < 2) {
      errors.productName = "نام کالا باید حداقل ۲ حرف داشته باشد.";
      isValid = false;
    }

    if (!originalPrice) {
      errors.originalPrice = "مبلغ اصلی الزامی است.";
      isValid = false;
    } else {
      const originalNum = Number(originalPrice.replace(/,/g, ""));
      if (originalNum <= 0) {
        errors.originalPrice = "مبلغ اصلی باید بزرگتر از صفر باشد.";
        isValid = false;
      }
    }

    if (!discountPrice) {
      errors.discountPrice = "مبلغ تخفیف الزامی است.";
      isValid = false;
    } else {
      const discountNum = Number(discountPrice.replace(/,/g, ""));
      if (discountNum <= 0) {
        errors.discountPrice = "مبلغ تخفیف باید بزرگتر از صفر باشد.";
        isValid = false;
      }
    }

    if (originalPrice && discountPrice) {
      const originalNum = Number(originalPrice.replace(/,/g, ""));
      const discountNum = Number(discountPrice.replace(/,/g, ""));
      if (originalNum <= discountNum) {
        errors.priceComparison = "مبلغ تخفیف باید کمتر از مبلغ اصلی باشد.";
        isValid = false;
      }
    }

    if (!message.trim()) {
      errors.message = "متن تبلیغ الزامی است.";
      isValid = false;
    } else if (message.trim().length < 10) {
      errors.message = "متن تبلیغ باید حداقل ۱۰ حرف داشته باشد.";
      isValid = false;
    }

    if (recipients.length === 0) {
      errors.recipients = "حداقل یک گروه گیرنده را انتخاب کنید.";
      isValid = false;
    }

    if (productLink && !isValidUrl(productLink)) {
      errors.productLink = "لینک محصول معتبر نیست.";
      isValid = false;
    }

    setFieldErrors(errors);
    return isValid;
  };

  const handleRecipientToggle = (value: RecipientType) => {
    if (value === "all") {
      setRecipients(["all"]);
      setFieldErrors((prev) => ({ ...prev, recipients: "" }));
    } else {
      const newRecipients = recipients.filter((r) => r !== "all");
      if (newRecipients.includes(value)) {
        setRecipients(newRecipients.filter((r) => r !== value));
      } else {
        setRecipients([...newRecipients, value]);
      }
      if (newRecipients.length > 0 || (value as RecipientType) !== "all") {
        setFieldErrors((prev) => ({ ...prev, recipients: "" }));
      }

    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      showValidationError("لطفاً خطاهای فرم را بررسی و اصلاح کنید.");
      return;
    }

    const originalNum = Number(originalPrice.replace(/,/g, ""));
    const discountNum = Number(discountPrice.replace(/,/g, ""));

    onSubmit({
      productName,
      originalPrice: originalNum,
      discountPrice: discountNum,
      duration,
      message,
      recipients,
      productLink,
    });
  };

  const resetForm = () => {
    setProductName("");
    setOriginalPrice("");
    setDiscountPrice("");
    setDuration("24");
    setMessage("");
    setRecipients([]);
    setProductLink("");
    setFieldErrors({});
  };

  const calculateDiscount = () => {
    const original = Number(originalPrice.replace(/,/g, ""));
    const discount = Number(discountPrice.replace(/,/g, ""));
    if (original && discount && original > discount) {
      return Math.round(((original - discount) / original) * 100);
    }
    return 0;
  };

  return (
    <>
      <SuccessNotification
        title="آفر با موفقیت ثبت شد!"
        message="آفر جدید به لیست اضافه شد."
        show={showSuccess}
        onClose={() => setShowSuccess(false)}
        duration={5000}
        type="success"
      />

      <ValidationError
        message={validationMessage}
        type="error"
        show={showValidation}
        onClose={() => setShowValidation(false)}
        autoClose={true}
        autoCloseDuration={5000}
        position="top"
      />

      <div className="mx-auto max-w-4xl rounded-2xl border border-border-base bg-bg-panel p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-bg-brand-soft">
            <RocketIcon size={20} className="text-brand" />
          </div>
          <h2 className="text-lg font-bold text-text-primary">
            ایجاد آفر جدید
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-semibold text-text-secondary">
                نام کالا <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <Package
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                  size={18}
                />
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => {
                    setProductName(e.target.value);
                    if (e.target.value.trim()) {
                      setFieldErrors((prev) => ({ ...prev, productName: "" }));
                    }
                  }}
                  className={`w-full rounded-xl border ${
                    fieldErrors.productName
                      ? "border-danger"
                      : "border-border-base"
                  } bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10`}
                  placeholder="مثال: هدفون بی‌سیم سونی"
                />
              </div>
              <FieldValidation
                message={fieldErrors.productName || ""}
                show={!!fieldErrors.productName}
                type="error"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-text-secondary">
                لینک محصول
              </label>
              <div className="relative">
                <LinkIcon
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                  size={18}
                />
                <input
                  type="url"
                  value={productLink}
                  onChange={(e) => {
                    setProductLink(e.target.value);
                    if (e.target.value && isValidUrl(e.target.value)) {
                      setFieldErrors((prev) => ({ ...prev, productLink: "" }));
                    }
                  }}
                  className={`w-full rounded-xl border ${
                    fieldErrors.productLink
                      ? "border-danger"
                      : "border-border-base"
                  } bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10`}
                  placeholder="https://example.com/product"
                />
              </div>
              <FieldValidation
                message={fieldErrors.productLink || ""}
                show={!!fieldErrors.productLink}
                type="error"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div>
              <label className="mb-2 block text-sm font-semibold text-text-secondary">
                مبلغ اصلی (تومان) <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <DollarSign
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                  size={18}
                />
                <input
                  type="text"
                  value={originalPrice}
                  onChange={(e) => {
                    const value = e.target.value.replace(/,/g, "");
                    if (/^\d*$/.test(value)) {
                      setOriginalPrice(Number(value).toLocaleString());
                      setFieldErrors((prev) => ({
                        ...prev,
                        originalPrice: "",
                        priceComparison: "",
                      }));
                    }
                  }}
                  className={`w-full rounded-xl border ${
                    fieldErrors.originalPrice
                      ? "border-danger"
                      : "border-border-base"
                  } bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10`}
                  placeholder="۱۵,۰۰۰,۰۰۰"
                />
              </div>
              <FieldValidation
                message={fieldErrors.originalPrice || ""}
                show={!!fieldErrors.originalPrice}
                type="error"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-text-secondary">
                مبلغ تخفیف (تومان) <span className="text-danger">*</span>
              </label>
              <div className="relative">
                <DollarSign
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle"
                  size={18}
                />
                <input
                  type="text"
                  value={discountPrice}
                  onChange={(e) => {
                    const value = e.target.value.replace(/,/g, "");
                    if (/^\d*$/.test(value)) {
                      setDiscountPrice(Number(value).toLocaleString());
                      setFieldErrors((prev) => ({
                        ...prev,
                        discountPrice: "",
                        priceComparison: "",
                      }));
                    }
                  }}
                  className={`w-full rounded-xl border ${
                    fieldErrors.discountPrice
                      ? "border-danger"
                      : "border-border-base"
                  } bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10`}
                  placeholder="۱۲,۰۰۰,۰۰۰"
                />
              </div>
              {fieldErrors.discountPrice && (
                <FieldValidation
                  message={fieldErrors.discountPrice}
                  show={true}
                  type="error"
                />
              )}
              {calculateDiscount() > 0 && !fieldErrors.priceComparison && (
                <p className="mt-1.5 text-xs text-success">
                  {toFa(calculateDiscount())}٪ تخفیف
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-text-secondary">
                مدت تخفیف <span className="text-danger">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setDuration("24")} className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition-all ${ duration === "24" ? "bg-brand text-white shadow-brand" : "border border-border-base bg-bg-page text-text-secondary hover:border-brand hover:text-brand" }`}>
                  <Clock size={16} />
                  ۲۴ ساعت
                </button>
                <button type="button" onClick={() => setDuration("48")} className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold transition-all ${ duration === "48" ? "bg-brand text-white shadow-brand" : "border border-border-base bg-bg-page text-text-secondary hover:border-brand hover:text-brand" }`}>
                  <Clock size={16} />
                  ۴۸ ساعت
                </button>
              </div>
            </div>
          </div>

          {fieldErrors.priceComparison && (
            <FieldValidation
              message={fieldErrors.priceComparison}
              show={true}
              type="error"
            />
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold text-text-secondary">
              متن تبلیغ <span className="text-danger">*</span>
            </label>
            <div className="relative">
              <FileText
                className="absolute right-3 top-3 text-text-subtle"
                size={18}
              />
              <textarea
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (e.target.value.trim().length >= 10) {
                    setFieldErrors((prev) => ({ ...prev, message: "" }));
                  }
                }}
                className={`min-h-[90px] w-full rounded-xl border ${
                  fieldErrors.message ? "border-danger" : "border-border-base"
                } bg-bg-page py-3 pl-4 pr-10 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10`}
                placeholder="متن پیام تبلیغاتی خود را بنویسید..."
              />
            </div>
            <FieldValidation
              message={fieldErrors.message || ""}
              show={!!fieldErrors.message}
              type="error"
            />
            <p className="mt-1 text-xs text-text-muted">
              {message.length}/۱۰ حرف (حداقل ۱۰ حرف)
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-text-secondary">
              گیرندگان <span className="text-danger">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {recipientOptions.map((option) => (
                <button key={option.value} type="button" onClick={() => handleRecipientToggle(option.value)} className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${ recipients.includes(option.value) ? "bg-brand text-white shadow-brand" : "border border-border-base bg-bg-page text-text-secondary hover:border-brand hover:text-brand" }`}>
                  <Users size={16} />
                  {option.label}
                </button>
              ))}
            </div>
            {fieldErrors.recipients && (
              <FieldValidation
                message={fieldErrors.recipients}
                show={true}
                type="error"
              />
            )}
            {recipients.length > 0 && (
              <p className="mt-2 text-xs text-success">
                {toFa(recipients.length)} گروه انتخاب شده است
              </p>
            )}
          </div>

          <div className="flex items-center justify-start gap-3 border-t border-border-base pt-5">
            <Button
              type="submit"
              disabled={isSubmitting}
              variant="primary"
              size="lg"
              icon={Send}
              loading={isSubmitting}
            >
              {isSubmitting ? "در حال ذخیره..." : "ذخیره آفر"}
            </Button>
            <Button type="button" onClick={resetForm} variant="secondary" size="lg" hideIcon className="px-5 py-2.5">
              پاک کردن فرم
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
