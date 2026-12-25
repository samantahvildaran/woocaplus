"use client";
import Button from "@/components/ui/Button";

import { useState } from "react";
import InputField from "@/components/ui/InputField";
import FieldValidation from "@/components/ui/FieldValidation";
import { auth } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

export default function ChangePasswordForm() {
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });
  const [errors, setErrors] = useState({
    passwordMatch: "",
    passwordStrength: "",
  });
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const validatePasswordStrength = (value: string) => {
    if (!value) return "";
    if (value.length < 6) return "رمز عبور باید حداقل ۶ کاراکتر باشد";
    if (!/[A-Z]/.test(value))
      return "رمز عبور باید شامل حداقل یک حرف بزرگ باشد";
    if (!/[0-9]/.test(value)) return "رمز عبور باید شامل حداقل یک عدد باشد";
    return "";
  };

  const handlePasswordChange = (
    field: keyof typeof passwords,
    value: string,
  ) => {
    setPasswords((prev) => ({ ...prev, [field]: value }));
    setErrorMessage("");
    setSuccessMessage("");

    if (field === "new") {
      setErrors((prev) => ({
        ...prev,
        passwordStrength: validatePasswordStrength(value),
      }));
      if (passwords.confirm && value !== passwords.confirm) {
        setErrors((prev) => ({
          ...prev,
          passwordMatch: "رمز عبور و تکرار آن مطابقت ندارند",
        }));
      } else {
        setErrors((prev) => ({ ...prev, passwordMatch: "" }));
      }
    }

    if (field === "confirm") {
      if (passwords.new && value !== passwords.new) {
        setErrors((prev) => ({
          ...prev,
          passwordMatch: "رمز عبور و تکرار آن مطابقت ندارند",
        }));
      } else {
        setErrors((prev) => ({ ...prev, passwordMatch: "" }));
      }
    }
  };

  const handleChangePassword = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    // اعتبارسنجی
    if (!passwords.current) {
      setErrorMessage("رمز عبور فعلی الزامی است");
      return;
    }
    if (!passwords.new) {
      setErrorMessage("رمز عبور جدید الزامی است");
      return;
    }
    if (passwords.new.length < 6) {
      setErrorMessage("رمز عبور جدید باید حداقل ۶ کاراکتر باشد");
      return;
    }
    if (passwords.new !== passwords.confirm) {
      setErrorMessage("رمز عبور و تکرار آن مطابقت ندارند");
      return;
    }

    setLoading(true);
    try {
      const token = auth.getAccessToken();

      const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: passwords.current,
          newPassword: passwords.new,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "خطا در تغییر رمز");
      }

      setSuccessMessage("✅ رمز عبور با موفقیت تغییر یافت");

      // پاک کردن فیلدها
      setPasswords({ current: "", new: "", confirm: "" });
    } catch (err: any) {
      setErrorMessage(err.message || "خطا در تغییر رمز عبور");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-6 pt-2">
      <h3 className="text-right text-[15px] font-bold text-text-primary">
        تغییر کلمه‌ی عبور
      </h3>

      {/* پیام‌ها */}
      {errorMessage && (
        <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-3 text-right text-xs text-red-500">
          {errorMessage}
        </div>
      )}
      {successMessage && (
        <div className="rounded-xl border border-green-500/25 bg-green-500/10 p-3 text-right text-xs text-green-500">
          {successMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <InputField
          label="رمز عبور فعلی"
          required
          type="password"
          value={passwords.current}
          onChange={(e) => handlePasswordChange("current", e.target.value)}
        />

        <div className="hidden md:block"></div>

        <div>
          <InputField
            label="کلمه ی عبور جدید"
            required
            type="password"
            value={passwords.new}
            onChange={(e) => handlePasswordChange("new", e.target.value)}
          />
          <FieldValidation
            message={errors.passwordStrength}
            show={!!errors.passwordStrength}
            type="warning"
          />
        </div>

        <div>
          <InputField
            label="تایید کلمه ی عبور جدید"
            required
            type="password"
            value={passwords.confirm}
            onChange={(e) => handlePasswordChange("confirm", e.target.value)}
          />
          <FieldValidation
            message={errors.passwordMatch}
            show={!!errors.passwordMatch}
            type="error"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
        <Button onClick={handleChangePassword} disabled={loading} variant="success" size="lg" hideIcon className="h-11 min-w-[140px] px-6">
          {loading ? "در حال تغییر..." : "تغییر کلمه‌ی عبور"}
        </Button>
      </div>
    </section>
  );
}
