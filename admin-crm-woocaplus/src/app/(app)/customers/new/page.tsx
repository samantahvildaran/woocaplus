// app/(app)/customers/new/page.tsx
"use client";

import Button from "@/components/ui/Button";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { customersApi, packagesApi } from "@/lib/api-client";
import { jalaliToGregorian } from "@/lib/jalali";
import { toast } from "@/components/ui/Toast";
import InputField from "@/components/ui/InputField";
import FieldValidation from "@/components/ui/FieldValidation";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import JalaliDatePicker from "@/components/ui/JalaliDatePicker";
import {
  ArrowRight,
  User,
  Smartphone,
  Mail,
  Save,
  Loader2,
  Building,
  UserCircle,
  Users,
} from "lucide-react";
import ostanData from "@/utils/ostan.json";
import shahrData from "@/utils/shahr.json";

type PersonType = "حقیقی" | "حقوقی";
type Gender = "مرد" | "زن";

interface FormState {
  personType: PersonType;
  // 🔥 جدا برای حقیقی و حقوقی
  personalName: string; // نام و نام خانوادگی (حقیقی)
  representativeName: string; // نام نماینده (حقوقی)
  companyName: string; // نام شرکت (حقوقی)
  mobile: string;
  email: string;
  postalCode: string;
  province: string;
  city: string;
  address: string;
  websiteUrl: string;
  package: string;
  purchaseDate: string;
  activationDate: string;
  paymentStatus: string;
  systemStatus: string;
  gender: Gender | "";
  birthDate: string;
}

const emptyForm: FormState = {
  personType: "حقیقی",
  personalName: "",
  representativeName: "",
  companyName: "",
  mobile: "",
  email: "",
  postalCode: "",
  province: "",
  city: "",
  address: "",
  websiteUrl: "",
  package: "",
  purchaseDate: "",
  activationDate: "",
  paymentStatus: "در انتظار",
  systemStatus: "در حال نصب",
  gender: "",
  birthDate: "",
};

const genderOptions: DropdownOption[] = [
  { value: "مرد", label: "مرد", icon: User },
  { value: "زن", label: "زن", icon: Users },
];

export default function NewCustomerPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});

  const [packageOptions, setPackageOptions] = useState<DropdownOption[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(true);

  const provinceOptions: DropdownOption[] = ostanData.map((o) => ({
    value: o.name,
    label: o.name,
  }));
  const cityOptions: DropdownOption[] = shahrData
    .filter(
      (s) => s.ostan === ostanData.find((o) => o.name === form.province)?.id,
    )
    .map((s) => ({ value: s.name, label: s.name }));

  useEffect(() => {
    const loadPackages = async () => {
      try {
        const result = await packagesApi.getAll();
        if (result.success && result.data) {
          const options = result.data.map((pkg: any) => ({
            value: pkg.name,
            label: `${pkg.name} (${Number(pkg.price || 0).toLocaleString("fa-IR")} تومان)`,
          }));
          setPackageOptions(options);
          if (options.length > 0 && !form.package) {
            setForm((prev) => ({ ...prev, package: options[0].value }));
          }
        }
      } catch {
        /* ignore */
      } finally {
        setLoadingPackages(false);
      }
    };
    loadPackages();
  }, []);

  const handleProvinceChange = (value: string) => {
    setForm((prev) => ({ ...prev, province: value, city: "" }));
  };

  const handleChange = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
    if (serverErrors[field])
      setServerErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({
      ...prev,
      mobile: e.target.value.replace(/\D/g, "").slice(0, 11),
    }));
  };

  const handlePersonTypeChange = (type: PersonType) => {
    if (type === form.personType) return;
    setForm((prev) => ({ ...prev, personType: type }));
    setErrors({});
    setServerErrors({});
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (form.personType === "حقیقی") {
      if (!form.personalName.trim())
        errs.personalName = "نام و نام خانوادگی الزامی است";
    } else {
      if (!form.companyName.trim()) errs.companyName = "نام شرکت الزامی است";
      if (!form.representativeName.trim())
        errs.representativeName = "نام نماینده الزامی است";
    }

    if (!form.mobile.trim()) errs.mobile = "شماره موبایل الزامی است";
    else if (!/^09\d{9}$/.test(form.mobile))
      errs.mobile = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود";

    if (form.personType === "حقیقی" && !form.gender)
      errs.gender = "انتخاب جنسیت الزامی است";

    if (form.birthDate) {
      const gregorian = jalaliToGregorian(form.birthDate);
      if (gregorian) {
        const birthDate = new Date(gregorian);
        const minDate = new Date();
        minDate.setFullYear(minDate.getFullYear() - 15);
        if (birthDate > minDate) {
          errs.birthDate = "حداقل سن ۱۵ سال الزامی است";
        }
      }
    }

    if (form.postalCode && !/^\d{10}$/.test(form.postalCode))
      errs.postalCode = "کد پستی باید ۱۰ رقم باشد";

    if (!form.province) errs.province = "انتخاب استان الزامی است";
    if (!form.city) errs.city = "انتخاب شهر الزامی است";
    if (!form.websiteUrl.trim()) errs.websiteUrl = "وب‌سایت الزامی است";
    if (!form.package) errs.package = "انتخاب پکیج الزامی است";
    if (!form.purchaseDate) errs.purchaseDate = "تاریخ خرید الزامی است";
    if (!form.activationDate)
      errs.activationDate = "تاریخ فعال‌سازی الزامی است";

    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.warning("لطفاً خطاهای فرم را بررسی کنید");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setServerErrors({});

    try {
      const body: Record<string, any> = {
        name:
          form.personType === "حقیقی"
            ? form.personalName
            : form.representativeName,
        mobile: form.mobile,
        email: form.email || null,
        personType: form.personType,
        companyName: form.personType === "حقوقی" ? form.companyName : null,
        postalCode: form.postalCode || null,
        province: form.province,
        city: form.city,
        address: form.address || null,
        websiteUrl: form.websiteUrl,
        package: form.package,
        purchaseDate: jalaliToGregorian(form.purchaseDate),
        activationDate: jalaliToGregorian(form.activationDate),
        paymentStatus: form.paymentStatus,
        systemStatus: form.systemStatus,
        gender: form.personType === "حقیقی" ? form.gender : null,
        birthDate: form.birthDate ? jalaliToGregorian(form.birthDate) : null,
      };

      const result = await customersApi.create(body);

      if (result.success) {
        toast.success("مشتری با موفقیت ثبت شد");
        setTimeout(() => router.push("/customers/list"), 1500);
      } else {
        const msg = result.message || result.error || "";
        if (
          msg.includes("mobile") ||
          msg.includes("موبایل") ||
          msg.includes("تکراری")
        ) {
          setServerErrors({ mobile: "این شماره موبایل قبلاً ثبت شده است" });
        } else if (
          msg.includes("email") ||
          msg.includes("ایمیل") ||
          msg.includes("تکراری")
        ) {
          setServerErrors({ email: "این ایمیل قبلاً ثبت شده است" });
        } else {
          toast.error("خطا", msg || "خطا در ثبت مشتری");
        }
      }
    } catch (err: any) {
      const msg = err.message || "";
      if (msg.includes("mobile") || msg.includes("موبایل")) {
        setServerErrors({ mobile: "این شماره موبایل قبلاً ثبت شده است" });
      } else if (msg.includes("email") || msg.includes("ایمیل")) {
        setServerErrors({ email: "این ایمیل قبلاً ثبت شده است" });
      } else {
        toast.error("خطا", msg || "مشکلی پیش آمد");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen p-4 sm:p-6">
      <div className="mx-auto max-w-[1080px]">
        <div className="overflow-visible rounded-2xl border border-gray-200 bg-white dark:border-[#1e1e1e]/50 dark:bg-[#161616]">
          <div className="flex items-center justify-between border-b border-gray-200 px-6 py-5 dark:border-[#1e1e1e]/50">
            <div className="flex items-center gap-3">
              <Link
                href="/customers/list"
                className="rounded-xl p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#3b82f6] dark:text-gray-400 dark:hover:bg-[#1e1e1e] dark:hover:text-[#3b82f6]"
              >
                <ArrowRight size={20} />
              </Link>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                افزودن مشتری جدید
              </h1>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 p-6"
            dir="rtl"
          >
            {/* Person Type */}
            <div>
              <label className="mb-3 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                نوع شخص
              </label>
              <div className="flex gap-2">
                <Button type="button" onClick={() => handlePersonTypeChange("حقیقی")} className={`flex flex-1 items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${ form.personType === "حقیقی" ? "border-[#3b82f6] bg-[#3b82f6]/5 text-[#3b82f6] shadow-sm" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-gray-400" }`} variant="secondary" hideIcon>
                  <UserCircle size={20} />
                  <span>حقیقی</span>
                  {form.personType === "حقیقی" && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#3b82f6]">
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="white"
                        strokeWidth="3"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                </Button>
                <Button type="button" onClick={() => handlePersonTypeChange("حقوقی")} className={`flex flex-1 items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-sm font-medium transition-all ${ form.personType === "حقوقی" ? "border-[#8b5cf6] bg-[#8b5cf6]/5 text-[#8b5cf6] shadow-sm" : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-gray-400" }`} variant="secondary" hideIcon>
                  <Building size={20} />
                  <span>حقوقی</span>
                  {form.personType === "حقوقی" && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8b5cf6]">
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="white"
                        strokeWidth="3"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                </Button>
              </div>
            </div>

            {/* 🔥 حقیقی - نام و نام خانوادگی */}
            {form.personType === "حقیقی" && (
              <div>
                <InputField
                  label="نام و نام خانوادگی"
                  required
                  value={form.personalName}
                  onChange={(e) => handleChange("personalName", e.target.value)}
                  placeholder="نام و نام خانوادگی"
                  disabled={isSubmitting}
                />
                {errors.personalName && (
                  <FieldValidation
                    message={errors.personalName}
                    show
                    type="error"
                  />
                )}
              </div>
            )}

            {/* 🔥 حقوقی - نام شرکت و نام نماینده */}
            {form.personType === "حقوقی" && (
              <>
                <div>
                  <InputField
                    label="نام شرکت"
                    required
                    value={form.companyName}
                    onChange={(e) =>
                      handleChange("companyName", e.target.value)
                    }
                    placeholder="نام شرکت"
                    disabled={isSubmitting}
                  />
                  {errors.companyName && (
                    <FieldValidation
                      message={errors.companyName}
                      show
                      type="error"
                    />
                  )}
                </div>
                <div>
                  <InputField
                    label="نام نماینده"
                    required
                    value={form.representativeName}
                    onChange={(e) =>
                      handleChange("representativeName", e.target.value)
                    }
                    placeholder="نام نماینده"
                    disabled={isSubmitting}
                  />
                  {errors.representativeName && (
                    <FieldValidation
                      message={errors.representativeName}
                      show
                      type="error"
                    />
                  )}
                </div>
              </>
            )}

            {/* مشترک */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <InputField
                  label="شماره موبایل"
                  required
                  value={form.mobile}
                  onChange={handleMobileChange}
                  placeholder="09123456789"
                  dir="ltr"
                  disabled={isSubmitting}
                />
                {errors.mobile && (
                  <FieldValidation message={errors.mobile} show type="error" />
                )}
                {serverErrors.mobile && (
                  <FieldValidation
                    message={serverErrors.mobile}
                    show
                    type="error"
                  />
                )}
              </div>

              {form.personType === "حقیقی" && (
                <div>
                  <CustomDropdown
                    label="جنسیت"
                    required
                    options={genderOptions}
                    value={form.gender}
                    onChange={(v) => handleChange("gender", v)}
                    placeholder="انتخاب جنسیت"
                  />
                  {errors.gender && (
                    <FieldValidation
                      message={errors.gender}
                      show
                      type="error"
                    />
                  )}
                </div>
              )}

              <div>
                <JalaliDatePicker
                  label="تاریخ تولد"
                  value={form.birthDate}
                  onChange={(val) => handleChange("birthDate", val)}
                  disabled={isSubmitting}
                />
                {errors.birthDate && (
                  <FieldValidation
                    message={errors.birthDate}
                    show
                    type="error"
                  />
                )}
              </div>

              <InputField
                label="ایمیل"
                value={form.email}
                onChange={(e) => handleChange("email", e.target.value)}
                placeholder="example@domain.com"
                dir="ltr"
                disabled={isSubmitting}
              />
              {serverErrors.email && (
                <FieldValidation
                  message={serverErrors.email}
                  show
                  type="error"
                />
              )}

              <div>
                <InputField
                  label="کد پستی"
                  value={form.postalCode}
                  onChange={(e) =>
                    handleChange(
                      "postalCode",
                      e.target.value.replace(/\D/g, "").slice(0, 10),
                    )
                  }
                  placeholder="۱۰ رقم (اختیاری)"
                  dir="ltr"
                  disabled={isSubmitting}
                />
                {errors.postalCode && (
                  <FieldValidation
                    message={errors.postalCode}
                    show
                    type="error"
                  />
                )}
              </div>
            </div>

            {/* استان و شهر */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <CustomDropdown
                  label="استان"
                  required
                  options={provinceOptions}
                  value={form.province}
                  onChange={handleProvinceChange}
                  placeholder="انتخاب استان"
                />
                {errors.province && (
                  <FieldValidation
                    message={errors.province}
                    show
                    type="error"
                  />
                )}
              </div>
              <div>
                <CustomDropdown
                  label="شهر"
                  required
                  options={cityOptions}
                  value={form.city}
                  onChange={(v) => handleChange("city", v)}
                  placeholder="انتخاب شهر"
                  disabled={!form.province}
                />
                {errors.city && (
                  <FieldValidation message={errors.city} show type="error" />
                )}
              </div>
            </div>

            {/* وب‌سایت */}
            <div>
              <InputField
                label="وب‌سایت"
                required
                value={form.websiteUrl}
                onChange={(e) => handleChange("websiteUrl", e.target.value)}
                placeholder="example.com"
                disabled={isSubmitting}
              />
              {errors.websiteUrl && (
                <FieldValidation
                  message={errors.websiteUrl}
                  show
                  type="error"
                />
              )}
            </div>

            {/* Package */}
            <div>
              {loadingPackages ? (
                <div className="text-sm text-gray-500">در حال بارگذاری...</div>
              ) : (
                <CustomDropdown
                  label="پکیج سرویس"
                  required
                  options={packageOptions}
                  value={form.package}
                  onChange={(v) => handleChange("package", v)}
                  placeholder="انتخاب پکیج"
                />
              )}
              {errors.package && (
                <FieldValidation message={errors.package} show type="error" />
              )}
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <JalaliDatePicker
                  label="تاریخ خرید"
                  value={form.purchaseDate}
                  onChange={(val) => handleChange("purchaseDate", val)}
                  disabled={isSubmitting}
                />
                {errors.purchaseDate && (
                  <FieldValidation
                    message={errors.purchaseDate}
                    show
                    type="error"
                  />
                )}
              </div>
              <div>
                <JalaliDatePicker
                  label="تاریخ فعال‌سازی"
                  value={form.activationDate}
                  onChange={(val) => handleChange("activationDate", val)}
                  disabled={isSubmitting}
                />
                {errors.activationDate && (
                  <FieldValidation
                    message={errors.activationDate}
                    show
                    type="error"
                  />
                )}
              </div>
            </div>

            {/* Status */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <CustomDropdown
                label="وضعیت پرداخت"
                required
                options={[
                  { value: "پرداخت شده", label: "پرداخت شده" },
                  { value: "در انتظار", label: "در انتظار" },
                  { value: "ناموفق", label: "ناموفق" },
                  { value: "استرداد", label: "استرداد" },
                ]}
                value={form.paymentStatus}
                onChange={(v) => handleChange("paymentStatus", v)}
                placeholder="انتخاب وضعیت"
              />
              <CustomDropdown
                label="وضعیت سامانه"
                required
                options={[
                  { value: "فعال", label: "فعال" },
                  { value: "غیرفعال", label: "غیرفعال" },
                  { value: "در حال نصب", label: "در حال نصب" },
                ]}
                value={form.systemStatus}
                onChange={(v) => handleChange("systemStatus", v)}
                placeholder="انتخاب وضعیت"
              />
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end gap-3 border-t border-gray-200 pt-6 dark:border-[#1e1e1e]/50">
              <Button type="submit" disabled={isSubmitting} variant="primary" size="lg" hideIcon className="flex items-center gap-2 px-6 py-3">
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save size={18} />
                )}
                <span>{isSubmitting ? "در حال ثبت..." : "ثبت مشتری"}</span>
              </Button>
              <Link
                href="/customers/list"
                className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-[#1e1e1e]/50 dark:text-gray-400 dark:hover:bg-[#1e1e1e] dark:hover:text-white"
              >
                انصراف
              </Link>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
