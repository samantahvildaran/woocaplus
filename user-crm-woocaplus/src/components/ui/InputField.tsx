// src/components/ui/InputField.tsx
"use client";
import Button from "@/components/ui/Button";
import React, { useState, forwardRef, useId } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import FieldValidation from "./FieldValidation";

interface InputFieldProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> {
  label: string;
  required?: boolean;
  isValidated?: boolean;
  validationText?: string;
  error?: string;
  type?: "text" | "password" | "email" | "tel" | "number";
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  dir?: "ltr" | "rtl";
}

const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
  (
    {
      label,
      required,
      isValidated,
      validationText = "اعتبارسنجی شده",
      error,
      type = "text",
      leftIcon,
      rightIcon,
      dir = "rtl",
      className = "",
      onFocus,
      onBlur,
      disabled,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = props.id || `input-${generatedId.replace(/:/g, "")}`;
    const errorId = error ? `${inputId}-error` : undefined;
    const [isFocused, setIsFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === "password";
    const actualType = isPassword && showPassword ? "text" : type;

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(true);
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(false);
      onBlur?.(e);
    };

    return (
      <div className={`flex flex-col gap-2 ${className}`}>
        <div className="flex items-center justify-between px-1">
          <label
            htmlFor={inputId}
            className={`text-[13px] font-medium transition-colors ${
              error
                ? "text-danger"
                : isFocused
                  ? "text-brand"
                  : "text-text-primary"
            }`}
          >
            {label}
            {required && <span className="mr-1 text-danger">*</span>}
          </label>
          {isValidated && !error && (
            <div className="flex items-center gap-1 text-[11px] font-bold text-success">
              <Check size={12} strokeWidth={3} />
              <span>{validationText}</span>
            </div>
          )}
        </div>

        <div
          className={`group relative flex items-center overflow-hidden rounded-2xl border transition-all duration-200 ${
            error
              ? "border-danger/50 bg-danger/5 focus-within:border-danger focus-within:ring-4 focus-within:ring-danger/10"
              : isFocused
                ? "border-brand bg-bg-panel ring-4 ring-brand/10"
                : "border-border-base bg-bg-panel hover:border-brand/40"
          } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
        >
          {/* آیکون راست */}
          {rightIcon && (
            <div className="flex items-center justify-center pr-4 text-text-subtle">
              {rightIcon}
            </div>
          )}

          <input
            ref={ref}
            id={inputId}
            type={actualType}
            dir={dir}
            disabled={disabled}
            onFocus={handleFocus}
            onBlur={handleBlur}
            aria-invalid={Boolean(error)}
            aria-describedby={errorId}
            className={`h-11 w-full bg-transparent px-4 text-[14px] text-text-primary outline-none placeholder:text-text-subtle disabled:text-text-muted ${
              isPassword ? "pl-12" : ""
            }`}
            {...props}
          />

          {/* دکمه نمایش/مخفی رمز */}
          {isPassword && (
            <Button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"} aria-pressed={showPassword} variant="ghost" size="icon" hideIcon className="absolute left-3 flex h-8 w-8 items-center justify-center">
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </Button>
          )}

          {/* آیکون چپ (غیر از حالت پسورد) */}
          {!isPassword && leftIcon && (
            <div className="flex items-center justify-center pl-4 text-text-subtle">
              {leftIcon}
            </div>
          )}
        </div>

        {/* ارور زیر فیلد */}
        <div id={errorId} aria-live="polite">
          <FieldValidation message={error || ""} show={!!error} type="error" />
        </div>
      </div>
    );
  },
);

InputField.displayName = "InputField";

export default InputField;
