"use client";
import Button from "@/components/ui/Button";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  User,
  MapPin,
  Building2,
  ClipboardCheck,
} from "lucide-react";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import InputField from "@/components/ui/InputField";
import { SkeletonForm } from "@/components/ui/Skeleton";
import FieldValidation from "@/components/ui/FieldValidation";
import CustomCheckbox from "@/components/ui/CustomCheckbox";
import { getProfile } from "@/lib/auth-api";
import ostanData from "@/utils/ostan.json";
import shahrData from "@/utils/shahr.json";

const invoiceContacts: DropdownOption[] = [
  { value: "default", label: "استفاده از تماس پیش فرض (جزئیات بالا)" },
  { value: "alternative", label: "تماس جایگزین" },
];

const days = Array.from({ length: 31 }, (_, i) => ({
  value: String(i + 1),
  label: String(i + 1),
}));

const months = [
  { value: "1", label: "فروردین" },
  { value: "2", label: "اردیبهشت" },
  { value: "3", label: "خرداد" },
  { value: "4", label: "تیر" },
  { value: "5", label: "مرداد" },
  { value: "6", label: "شهریور" },
  { value: "7", label: "مهر" },
  { value: "8", label: "آبان" },
  { value: "9", label: "آذر" },
  { value: "10", label: "دی" },
  { value: "11", label: "بهمن" },
  { value: "12", label: "اسفند" },
];

const years = Array.from({ length: 80 }, (_, i) => ({
  value: String(1403 - i),
  label: String(1403 - i),
}));

type ProfileStep = 1 | 2 | 3 | 4;

export default function UserDetailsForm() {
  const [step, setStep] = useState<ProfileStep>(1);
  const [personType, setPersonType] = useState<"real" | "legal">("real");
  const [formData, setFormData] = useState<any>({
    firstName: "",
    familyName: "",
    mobile: "",
    email: "",
    postalCode: "",
    province: "",
    city: "",
    homeAddress: "",
    invoiceContact: "default",
    companyName: "",
    companyNationalId: "",
    registrationNumber: "",
    companyPhone: "",
    companyProvince: "",
    companyCity: "",
    companyAddress: "",
  });
  const [loading, setLoading] = useState(true);
  const [profileComplete, setProfileComplete] = useState(false);
  const [errors, setErrors] = useState({ email: "" });
  const [mobileVerified, setMobileVerified] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const provinces: DropdownOption[] = ostanData.map((o) => ({
    value: o.name,
    label: o.name,
  }));
  const [homeCities, setHomeCities] = useState<DropdownOption[]>([]);
  const [companyCities, setCompanyCities] = useState<DropdownOption[]>([]);

  const totalSteps = personType === "legal" ? 2 : 3;

  // ----- بررسی کامل بودن هر گام -----
  const isStepComplete = (s: number): boolean => {
    switch (s) {
      case 1:
        if (personType === "legal") {
          return (
            !!formData.companyName &&
            !!formData.companyNationalId &&
            !!formData.firstName &&
            !!formData.familyName
          );
        } else {
          return (
            !!formData.firstName &&
            !!formData.familyName &&
            !!formData.invoiceContact
          );
        }
      case 2:
        if (personType === "legal") return false;
        return !!formData.province && !!formData.city;
      case 3:
        return false;
      default:
        return false;
    }
  };

  const isStepAccessible = (s: number): boolean => {
    if (s === 1) return true;
    return isStepComplete(s - 1);
  };

  const handleStepClick = (targetStep: number) => {
    if (targetStep <= step || isStepAccessible(targetStep)) {
      setStep(targetStep as ProfileStep);
    }
  };

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      setLoading(true);
      const response = await getProfile();
      const userData = response.user || response;
      const updated = {
        firstName: userData.firstName || "",
        familyName: userData.familyName || "",
        mobile: userData.mobile || "",
        email: userData.email || "",
        postalCode: userData.postalCode || "",
        province: userData.province || "",
        city: userData.city || "",
        homeAddress: userData.homeAddress || "",
        invoiceContact: userData.invoiceContact || "default",
        companyName: userData.companyName || "",
        companyNationalId: userData.companyNationalId || "",
        registrationNumber: userData.registrationNumber || "",
        companyPhone: userData.companyPhone || "",
        companyProvince: userData.companyProvince || "",
        companyCity: userData.companyCity || "",
        companyAddress: userData.companyAddress || "",
      };

      setFormData(updated);
      setPersonType(userData.personType || "real");
      setMobileVerified(userData.mobileValidated || false);

      let isPersonComplete = false;
      if (userData.personType === "legal") {
        isPersonComplete =
          !!updated.companyName &&
          !!updated.companyNationalId &&
          !!updated.firstName &&
          !!updated.familyName;
      } else {
        isPersonComplete =
          !!updated.firstName &&
          !!updated.familyName &&
          !!updated.province &&
          !!updated.city &&
          !!updated.invoiceContact;
      }

      setProfileComplete(isPersonComplete);

      if (!isPersonComplete) {
        if (userData.personType === "legal") {
          if (
            !updated.companyName ||
            !updated.companyNationalId ||
            !updated.firstName ||
            !updated.familyName
          )
            setStep(1);
        } else {
          if (
            !updated.firstName ||
            !updated.familyName ||
            !updated.invoiceContact
          )
            setStep(1);
          else if (!updated.province || !updated.city) setStep(2);
        }
      }
    } catch (error) {
      console.error("خطا:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (personType !== "real" || !formData.province) {
      setHomeCities([]);
      return;
    }
    const ostan = ostanData.find((o) => o.name === formData.province);
    if (!ostan) {
      setHomeCities([]);
      return;
    }
    setHomeCities(
      shahrData
        .filter((c) => c.ostan === ostan.id)
        .map((c) => ({ value: c.name, label: c.name })),
    );
  }, [formData.province, personType]);

  useEffect(() => {
    if (personType !== "legal" || !formData.companyProvince) {
      setCompanyCities([]);
      return;
    }
    const ostan = ostanData.find((o) => o.name === formData.companyProvince);
    if (!ostan) {
      setCompanyCities([]);
      return;
    }
    setCompanyCities(
      shahrData
        .filter((c) => c.ostan === ostan.id)
        .map((c) => ({ value: c.name, label: c.name })),
    );
  }, [formData.companyProvince, personType]);

  const validateEmail = (value: string) => {
    if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      return "فرمت ایمیل صحیح نیست";
    return "";
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
    setSaveMessage("");
    if (field === "email")
      setErrors((prev) => ({ ...prev, email: validateEmail(value) }));
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage("");
    try {
      const token = localStorage.getItem("accessToken");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/users/profile`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            firstName: formData.firstName,
            familyName: formData.familyName,
            email: formData.email || undefined,
            postalCode:
              personType === "real"
                ? formData.postalCode || undefined
                : undefined,
            province:
              personType === "real"
                ? formData.province || undefined
                : undefined,
            city:
              personType === "real" ? formData.city || undefined : undefined,
            homeAddress:
              personType === "real"
                ? formData.homeAddress || undefined
                : undefined,
            invoiceContact: formData.invoiceContact || undefined,
            personType: personType,
            companyName:
              personType === "legal"
                ? formData.companyName || undefined
                : undefined,
            companyNationalId:
              personType === "legal"
                ? formData.companyNationalId || undefined
                : undefined,
            registrationNumber:
              personType === "legal"
                ? formData.registrationNumber || undefined
                : undefined,
            companyPhone:
              personType === "legal"
                ? formData.companyPhone || undefined
                : undefined,
            companyProvince:
              personType === "legal"
                ? formData.companyProvince || undefined
                : undefined,
            companyCity:
              personType === "legal"
                ? formData.companyCity || undefined
                : undefined,
            companyAddress:
              personType === "legal"
                ? formData.companyAddress || undefined
                : undefined,
          }),
        },
      );
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "خطا");
      }
      setSaveMessage("تغییرات با موفقیت ذخیره شد");
      setProfileComplete(true);
      setTimeout(() => setSaveMessage(""), 3000);
    } catch (err: any) {
      setSaveMessage(err.message || "خطا در ذخیره");
    } finally {
      setSaving(false);
    }
  };

  const inputBase =
    "w-full rounded-xl border px-3 py-3 text-sm font-semibold outline-none transition-all";
  const inputTheme =
    "border-[var(--color-border-base)] bg-[var(--color-bg-panel-alt)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-subtle)] focus:border-[var(--color-brand-700)] focus:ring-4 focus:ring-[var(--color-brand-700)]/10";

  if (loading) {
    return <SkeletonForm fields={5} />;
  }

  // ====================== حالت نمایش پروفایل کامل ======================
  if (profileComplete) {
    return (
      <div className="space-y-8" dir="rtl">
        <section>
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-lg font-bold text-text-primary">مشخصات من</h2>
            <div className="flex items-center gap-6">
              <span className="text-[13px] font-medium text-text-primary">
                نوع شخص:
              </span>
              <CustomCheckbox
                label="حقیقی"
                checked={personType === "real"}
                onChange={() => {
                  setPersonType("real");
                  setFormData((prev: any) => ({
                    ...prev,
                    firstName: "",
                    familyName: "",
                    email: "",
                    companyName: "",
                    companyNationalId: "",
                    registrationNumber: "",
                    companyPhone: "",
                    companyProvince: "",
                    companyCity: "",
                    companyAddress: "",
                  }));
                  setProfileComplete(false);
                }}
              />
              <CustomCheckbox
                label="حقوقی"
                checked={personType === "legal"}
                onChange={() => {
                  setPersonType("legal");
                  setFormData((prev: any) => ({
                    ...prev,
                    firstName: "",
                    familyName: "",
                    email: "",
                    postalCode: "",
                    province: "",
                    city: "",
                    homeAddress: "",
                  }));
                  setProfileComplete(false);
                }}
              />
            </div>
          </div>
        </section>

        <div className="rounded-2xl border border-[var(--color-success)]/20 bg-[var(--color-success)]/5 p-4">
          <div className="flex items-center gap-3">
            <ShieldCheck size={20} className="text-[var(--color-success)]" />
            <div className="flex-1 text-right">
              <p className="text-xs text-[var(--color-text-muted)]">
                شماره موبایل
              </p>
              <p className="text-sm font-bold" dir="ltr">
                {formData.mobile}
              </p>
            </div>
            <span className="rounded-full bg-[var(--color-success)]/10 px-3 py-1 text-[10px] font-bold text-[var(--color-success)]">
              تایید شده
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--color-success)]/20 bg-[var(--color-success)]/5 p-4 text-center">
          <Check
            size={32}
            className="mx-auto mb-2 text-[var(--color-success)]"
          />
          <p className="text-sm font-semibold text-[var(--color-success)]">
            پروفایل شما تکمیل است
          </p>
          <Button onClick={() => setProfileComplete(false)} variant="primary" size="sm" hideIcon className="mt-3 underline">
            ویرایش اطلاعات
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <InputField
            label="نام"
            value={formData.firstName}
            onChange={() => {}}
            readOnly
          />
          <InputField
            label="نام خانوادگی"
            value={formData.familyName}
            onChange={() => {}}
            readOnly
          />
          <InputField
            label="ایمیل"
            dir="ltr"
            value={formData.email || "-"}
            onChange={() => {}}
            readOnly
          />
          <InputField
            label="تماس صورتحساب"
            value={
              formData.invoiceContact === "default" ? "پیش‌فرض" : "جایگزین"
            }
            onChange={() => {}}
            readOnly
          />
          {personType === "real" && (
            <>
              <InputField
                label="استان"
                value={formData.province}
                onChange={() => {}}
                readOnly
              />
              <InputField
                label="شهر"
                value={formData.city}
                onChange={() => {}}
                readOnly
              />
              <InputField
                label="کد پستی"
                dir="ltr"
                value={formData.postalCode || "-"}
                onChange={() => {}}
                readOnly
              />
            </>
          )}
        </div>

        {personType === "legal" && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <InputField
              label="نام شرکت"
              value={formData.companyName}
              onChange={() => {}}
              readOnly
            />
            <InputField
              label="شناسه ملی"
              dir="ltr"
              value={formData.companyNationalId}
              onChange={() => {}}
              readOnly
            />
            <InputField
              label="شماره ثبت"
              value={formData.registrationNumber || "-"}
              onChange={() => {}}
              readOnly
            />
            <InputField
              label="تلفن شرکت"
              dir="ltr"
              value={formData.companyPhone || "-"}
              onChange={() => {}}
              readOnly
            />
            <InputField
              label="استان شرکت"
              value={formData.companyProvince || "-"}
              onChange={() => {}}
              readOnly
            />
            <InputField
              label="شهر شرکت"
              value={formData.companyCity || "-"}
              onChange={() => {}}
              readOnly
            />
            <div className="md:col-span-2">
              <InputField
                label="آدرس شرکت"
                value={formData.companyAddress || "-"}
                onChange={() => {}}
                readOnly
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  // ====================== استپ‌ها ======================
  const steps =
    personType === "legal"
      ? [
          { id: 1, title: "اطلاعات شرکت و نماینده", icon: Building2 },
          { id: 2, title: "تایید نهایی", icon: ClipboardCheck },
        ]
      : [
          { id: 1, title: "اطلاعات شخصی", icon: User },
          { id: 2, title: "اطلاعات مکانی و تنظیمات", icon: MapPin },
          { id: 3, title: "تایید نهایی", icon: ClipboardCheck },
        ];

  return (
    <div className="space-y-8" dir="rtl">
      <section>
        <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-bold text-text-primary">تکمیل پروفایل</h2>
          <div className="flex items-center gap-6">
            <span className="text-[13px] font-medium text-text-primary">
              نوع شخص:
            </span>
            <CustomCheckbox
              label="حقیقی"
              checked={personType === "real"}
              onChange={() => {
                setPersonType("real");
                setFormData((prev: any) => ({
                  ...prev,
                  firstName: "",
                  familyName: "",
                  email: "",
                  companyName: "",
                  companyNationalId: "",
                  registrationNumber: "",
                  companyPhone: "",
                  companyProvince: "",
                  companyCity: "",
                  companyAddress: "",
                }));
                setStep(1);
              }}
            />
            <CustomCheckbox
              label="حقوقی"
              checked={personType === "legal"}
              onChange={() => {
                setPersonType("legal");
                setFormData((prev: any) => ({
                  ...prev,
                  firstName: "",
                  familyName: "",
                  email: "",
                  postalCode: "",
                  province: "",
                  city: "",
                  homeAddress: "",
                }));
                setStep(1);
              }}
            />
          </div>
        </div>
        {personType === "legal" && (
          <FieldValidation
            message="شخصیت حقوقی بدین معنی است که شرکت باید در اداره ثبت شرکت ها ثبت شده باشد."
            show={true}
            type="warning"
          />
        )}
      </section>

      {/* موبایل قفل شده */}
      <div className="rounded-2xl border border-[var(--color-success)]/20 bg-[var(--color-success)]/5 p-4">
        <div className="flex items-center gap-3">
          <ShieldCheck size={20} className="text-[var(--color-success)]" />
          <div className="flex-1 text-right">
            <p className="text-xs text-[var(--color-text-muted)]">
              شماره موبایل
            </p>
            <p className="text-sm font-bold" dir="ltr">
              {formData.mobile}
            </p>
          </div>
          <span className="rounded-full bg-[var(--color-success)]/10 px-3 py-1 text-[10px] font-bold text-[var(--color-success)]">
            تایید شده
          </span>
        </div>
      </div>

      {/* استپ‌ها */}
      <div className="flex items-center justify-center gap-1">
        {steps.map((s, index) => {
          const complete = isStepComplete(s.id);
          const accessible = isStepAccessible(s.id);
          const current = step === s.id;
          const isLastStep = index === steps.length - 1;
          return (
            <div key={s.id} className="flex items-center gap-1">
              <Button onClick={() => handleStepClick(s.id)} disabled={!accessible && s.id > step} className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition-all ${ current ? "bg-[var(--color-brand)] text-white shadow-lg shadow-[var(--shadow-brand)]" : complete ? "bg-[var(--color-success)] text-white cursor-pointer" : accessible ? "bg-[var(--color-bg-panel-alt)] text-[var(--color-text-muted)] border border-[var(--color-border-base)] cursor-pointer" : "bg-[var(--color-bg-panel-alt)] text-[var(--color-text-muted)] border border-[var(--color-border-base)] opacity-40 cursor-not-allowed" }`} variant="secondary" hideIcon>
                {complete && !current && !isLastStep ? (
                  <Check size={14} />
                ) : (
                  s.id
                )}
              </Button>
              {index < steps.length - 1 && (
                <div
                  className={`h-0.5 w-5 rounded transition-all ${complete ? "bg-[var(--color-success)]" : "bg-[var(--color-border-base)]"}`}
                />
              )}
            </div>
          );
        })}
      </div>
      <p className="text-center text-xs font-semibold text-[var(--color-brand)]">
        {steps[step - 1].title}
      </p>

      {/* ===================== گام ۱ ===================== */}
      {step === 1 && (
        <div className="space-y-4 text-right">
          {personType === "legal" && (
            <>
              <h4 className="text-sm font-bold text-text-primary">
                مشخصات شرکت
              </h4>
              <CustomDropdown
                label="استان شرکت"
                options={provinces}
                value={formData.companyProvince}
                onChange={(v) => {
                  handleChange("companyProvince", v);
                  handleChange("companyCity", "");
                }}
                placeholder="انتخاب استان"
              />
              <CustomDropdown
                label="شهر شرکت"
                options={companyCities}
                value={formData.companyCity}
                onChange={(v) => handleChange("companyCity", v)}
                placeholder="انتخاب شهر"
              />
              <div>
                <label className="mb-1.5 block text-right text-xs font-semibold text-text-secondary">
                  نام شرکت *
                </label>
                <input
                  type="text"
                  placeholder="نام رسمی"
                  value={formData.companyName}
                  onChange={(e) => handleChange("companyName", e.target.value)}
                  className={`${inputBase} ${inputTheme}`}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-right text-xs font-semibold text-text-secondary">
                  شناسه ملی *
                </label>
                <input
                  type="text"
                  placeholder="۱۱ رقم"
                  maxLength={11}
                  value={formData.companyNationalId}
                  onChange={(e) =>
                    handleChange(
                      "companyNationalId",
                      e.target.value.replace(/\D/g, ""),
                    )
                  }
                  className={`${inputBase} ${inputTheme}`}
                  dir="ltr"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-right text-xs font-semibold text-text-secondary">
                    شماره ثبت
                  </label>
                  <input
                    type="text"
                    placeholder="شماره ثبت"
                    value={formData.registrationNumber}
                    onChange={(e) =>
                      handleChange("registrationNumber", e.target.value)
                    }
                    className={`${inputBase} ${inputTheme}`}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-right text-xs font-semibold text-text-secondary">
                    تلفن شرکت
                  </label>
                  <input
                    type="tel"
                    placeholder="02112345678"
                    value={formData.companyPhone}
                    onChange={(e) =>
                      handleChange("companyPhone", e.target.value)
                    }
                    className={`${inputBase} ${inputTheme}`}
                    dir="ltr"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-right text-xs font-semibold text-text-secondary">
                  آدرس شرکت
                </label>
                <textarea
                  placeholder="آدرس کامل شرکت"
                  value={formData.companyAddress}
                  onChange={(e) =>
                    handleChange("companyAddress", e.target.value)
                  }
                  className={`${inputBase} ${inputTheme} min-h-[80px]`}
                />
              </div>
              <hr className="my-6 border-border-base" />
              <h4 className="text-sm font-bold text-text-primary">
                اطلاعات نماینده شرکت
              </h4>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-right text-xs font-semibold text-text-secondary">
                {personType === "legal" ? "نام نماینده *" : "نام *"}
              </label>
              <input
                type="text"
                placeholder="نام"
                value={formData.firstName}
                onChange={(e) => handleChange("firstName", e.target.value)}
                className={`${inputBase} ${inputTheme}`}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-right text-xs font-semibold text-text-secondary">
                {personType === "legal"
                  ? "نام خانوادگی نماینده *"
                  : "نام خانوادگی *"}
              </label>
              <input
                type="text"
                placeholder="نام خانوادگی"
                value={formData.familyName}
                onChange={(e) => handleChange("familyName", e.target.value)}
                className={`${inputBase} ${inputTheme}`}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-right text-xs font-semibold text-text-secondary">
              ایمیل
            </label>
            <input
              type="email"
              placeholder="example@email.com"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              className={`${inputBase} ${inputTheme}`}
              dir="ltr"
            />
            <FieldValidation
              message={errors.email}
              show={!!errors.email}
              type="error"
            />
          </div>

          <CustomDropdown
            label="تماس صورتحساب پیش فرض *"
            options={invoiceContacts}
            value={formData.invoiceContact}
            onChange={(v) => handleChange("invoiceContact", v)}
          />
        </div>
      )}

      {/* ===================== گام ۲ (فقط حقیقی) ===================== */}
      {step === 2 && personType === "real" && (
        <div className="space-y-4 text-right">
          <CustomDropdown
            label="استان *"
            options={provinces}
            value={formData.province}
            onChange={(v) => {
              handleChange("province", v);
              handleChange("city", "");
            }}
            placeholder="انتخاب استان"
          />
          <CustomDropdown
            label="شهر *"
            options={homeCities}
            value={formData.city}
            onChange={(v) => handleChange("city", v)}
            placeholder="انتخاب شهر"
          />
          <div>
            <label className="mb-1.5 block text-right text-xs font-semibold text-text-secondary">
              کد پستی
            </label>
            <input
              type="text"
              placeholder="۱۰ رقم"
              maxLength={10}
              value={formData.postalCode}
              onChange={(e) =>
                handleChange("postalCode", e.target.value.replace(/\D/g, ""))
              }
              className={`${inputBase} ${inputTheme}`}
              dir="ltr"
            />
          </div>
        </div>
      )}

      {/* ===================== گام آخر: تأیید نهایی (جدول دوستونه با dir="auto") ===================== */}
      {((step === 2 && personType === "legal") ||
        (step === 3 && personType === "real")) && (
        <div className="space-y-4 text-right">
          <div className="rounded-2xl border border-[var(--color-brand)]/20 bg-[var(--color-brand)]/5 p-5 text-center">
            <ClipboardCheck
              size={40}
              className="mx-auto mb-3 text-[var(--color-success)]"
            />
            <h3 className="text-sm font-bold text-text-primary">
              خلاصه اطلاعات
            </h3>
            <p className="mt-1 text-xs text-text-muted">
              لطفاً اطلاعات خود را بررسی کنید.
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-border-base bg-bg-panel">
            <table className="w-full border-collapse text-xs">
              <tbody>
                {/* اطلاعات مشترک */}
                <tr className="border-b border-border-base">
                  <td className="w-1/2 px-4 py-3 text-text-muted" dir="auto">
                    نام و نام خانوادگی
                  </td>
                  <td
                    className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                    dir="auto"
                  >
                    {formData.firstName} {formData.familyName}
                  </td>
                </tr>
                <tr className="border-b border-border-base">
                  <td className="w-1/2 px-4 py-3 text-text-muted" dir="auto">
                    ایمیل
                  </td>
                  <td
                    className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                    dir="auto"
                  >
                    {formData.email || "وارد نشده"}
                  </td>
                </tr>
                <tr className="border-b border-border-base">
                  <td className="w-1/2 px-4 py-3 text-text-muted" dir="auto">
                    تماس صورتحساب
                  </td>
                  <td
                    className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                    dir="auto"
                  >
                    {formData.invoiceContact === "default"
                      ? "پیش‌فرض"
                      : "جایگزین"}
                  </td>
                </tr>

                {/* حقیقی: اطلاعات مکانی */}
                {personType === "real" && (
                  <>
                    <tr className="border-b border-border-base">
                      <td
                        className="w-1/2 px-4 py-3 text-text-muted"
                        dir="auto"
                      >
                        استان / شهر
                      </td>
                      <td
                        className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                        dir="auto"
                      >
                        {formData.province} - {formData.city}
                      </td>
                    </tr>
                    <tr>
                      <td
                        className="w-1/2 px-4 py-3 text-text-muted"
                        dir="auto"
                      >
                        کد پستی
                      </td>
                      <td
                        className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                        dir="auto"
                      >
                        {formData.postalCode || "وارد نشده"}
                      </td>
                    </tr>
                  </>
                )}

                {/* حقوقی: اطلاعات شرکت */}
                {personType === "legal" && (
                  <>
                    <tr className="border-b border-border-base">
                      <td
                        className="w-1/2 px-4 py-3 text-text-muted"
                        dir="auto"
                      >
                        نام شرکت
                      </td>
                      <td
                        className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                        dir="auto"
                      >
                        {formData.companyName}
                      </td>
                    </tr>
                    <tr className="border-b border-border-base">
                      <td
                        className="w-1/2 px-4 py-3 text-text-muted"
                        dir="auto"
                      >
                        شناسه ملی
                      </td>
                      <td
                        className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                        dir="auto"
                      >
                        {formData.companyNationalId}
                      </td>
                    </tr>
                    {formData.registrationNumber && (
                      <tr className="border-b border-border-base">
                        <td
                          className="w-1/2 px-4 py-3 text-text-muted"
                          dir="auto"
                        >
                          شماره ثبت
                        </td>
                        <td
                          className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                          dir="auto"
                        >
                          {formData.registrationNumber}
                        </td>
                      </tr>
                    )}
                    {formData.companyPhone && (
                      <tr className="border-b border-border-base">
                        <td
                          className="w-1/2 px-4 py-3 text-text-muted"
                          dir="auto"
                        >
                          تلفن شرکت
                        </td>
                        <td
                          className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                          dir="auto"
                        >
                          {formData.companyPhone}
                        </td>
                      </tr>
                    )}
                    {formData.companyProvince && (
                      <tr className="border-b border-border-base">
                        <td
                          className="w-1/2 px-4 py-3 text-text-muted"
                          dir="auto"
                        >
                          استان / شهر شرکت
                        </td>
                        <td
                          className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                          dir="auto"
                        >
                          {formData.companyProvince} - {formData.companyCity}
                        </td>
                      </tr>
                    )}
                    {formData.companyAddress && (
                      <tr>
                        <td
                          className="w-1/2 px-4 py-3 text-text-muted"
                          dir="auto"
                        >
                          آدرس شرکت
                        </td>
                        <td
                          className="w-1/2 px-4 py-3 font-semibold text-text-primary"
                          dir="auto"
                        >
                          {formData.companyAddress}
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* پیام ذخیره */}
      {saveMessage && (
        <div
          className={`rounded-xl p-3 text-center text-xs font-semibold ${saveMessage.includes("موفقیت") ? "bg-green-500/10 text-green-500 border border-green-500/25" : "bg-red-500/10 text-red-500 border border-red-500/25"}`}
        >
          {saveMessage}
        </div>
      )}

      {/* دکمه‌های ناوبری */}
      <div className="flex items-center justify-between gap-3 border-t border-border-base pt-4">
        <Button onClick={() => setStep((prev) => Math.max(1, prev - 1) as ProfileStep) } disabled={step === 1} variant="primary" size="sm" hideIcon className="flex items-center gap-1 px-4 py-2.5">
          <ChevronRight size={14} /> قبلی
        </Button>

        {step < totalSteps ? (
          <Button onClick={() => setStep((prev) => Math.min(totalSteps, prev + 1) as ProfileStep) } disabled={!isStepComplete(step)} variant="primary" size="sm" hideIcon className="flex items-center gap-1 px-6 py-2.5">
            بعدی <ChevronLeft size={14} />
          </Button>
        ) : (
          <Button onClick={handleSave} disabled={saving} variant="primary" size="sm" hideIcon className="flex items-center gap-2 px-6 py-2.5">
            <Check size={14} /> {saving ? "در حال ذخیره..." : "ذخیره اطلاعات"}
          </Button>
        )}
      </div>
    </div>
  );
}
