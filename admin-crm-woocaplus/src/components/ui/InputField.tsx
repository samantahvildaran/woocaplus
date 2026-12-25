// components/ui/InputField.tsx
"use client";

interface InputFieldProps {
  label: string;
  required?: boolean;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  disabled?: boolean;
  dir?: "rtl" | "ltr";
  readOnly?: boolean;
  isValidated?: boolean;
  validationText?: string;
  type?: string;
  className?: string;
}

export default function InputField({
  label,
  required,
  value,
  onChange,
  placeholder,
  disabled,
  dir = "rtl",
  readOnly,
  isValidated,
  validationText,
  type = "text",
  className = "",
}: InputFieldProps) {
  return (
    <div>
      <label className="mb-2 block text-right text-sm font-semibold text-gray-700 dark:text-gray-300">
        {label} {required && <span className="text-red-500">*</span>}
        {isValidated && validationText && (
          <span className="mr-2 text-xs text-green-600">{validationText}</span>
        )}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        dir={dir}
        className={`w-full rounded-xl border border-gray-200 bg-white py-3 px-4 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-[#3b82f6] focus:ring-4 focus:ring-[#3b82f6]/10 dark:border-[#1e1e1e]/50 dark:bg-[#0a0a0a] dark:text-white dark:placeholder:text-gray-600 ${readOnly ? "bg-gray-100 cursor-not-allowed" : ""} ${className}`}
      />
    </div>
  );
}
