"use client";

import { useState, useRef, useEffect } from "react";
import { LucideIcon, ChevronDown, Search } from "lucide-react";

export interface DropdownOption {
  value: string;
  label: string;
  icon?: LucideIcon;
  additionalInfo?: string;
  additionalInfoColor?: string; 
}

interface CustomDropdownProps {
  label?: string;
  placeholder?: string;
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  renderActions?: (option: DropdownOption) => React.ReactNode; 
}

export default function CustomDropdown({
  label,
  placeholder = "انتخاب کنید",
  options,
  value,
  onChange,
  required = false,
  className = "",
  searchable = false,
  searchPlaceholder = "جستجو...",
  renderActions,
}: CustomDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = options.find((option) => option.value === value);

  const filteredOptions = searchable
    ? options.filter(
        (option) =>
          option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          option.value.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : options;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearchQuery("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen, searchable]);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {label && (
        <label className="mb-1.5 block text-right text-xs font-medium text-text-primary">
          {label}
          {required && <span className="mr-1 text-destructive">*</span>}
        </label>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex w-full items-center justify-between rounded-xl border border-border-base bg-bg-panel px-3 py-2.5 text-right text-sm text-text-primary outline-none transition-all duration-200 hover:border-border-hover focus:border-ring focus:ring-2 focus:ring-ring/50 ${
          isOpen ? "border-primary ring-2 ring-primary/20" : ""
        }`}
      >
        {selectedOption ? (
          <div className="flex items-center gap-2">
            {selectedOption.icon && (
              <selectedOption.icon size={16} className="text-primary" />
            )}
            <span>{selectedOption.label}</span>
          </div>
        ) : (
          <span className="text-text-muted">{placeholder}</span>
        )}
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-300 ease-in-out ${
            isOpen ? "rotate-180 text-primary" : "text-text-muted"
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-[150] mt-2 w-full overflow-hidden rounded-xl border border-border-base bg-bg-panel/95 shadow-xl backdrop-blur-xl animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-200">
          {searchable && (
            <div className="relative px-3 pt-3 pb-2">
              <Search
                className="absolute right-6 top-1/2 -translate-y-1/2 text-text-muted"
                size={16}
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-lg border border-border-base bg-bg-panel py-2 pl-3 pr-9 text-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}
          <div
            className="max-h-[280px] overflow-y-auto overflow-x-hidden p-1"
            style={{
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(155, 155, 155, 0.5) transparent",
            }}
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <div
                  key={option.value}
                  className={`group flex items-center justify-between gap-2 rounded-lg transition-all duration-200 ${
                    value === option.value
                      ? "bg-primary/10"
                      : "hover:bg-surface-hover"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onChange(option.value);
                      setIsOpen(false);
                      setSearchQuery("");
                    }}
                    className="flex flex-1 items-start gap-2.5 px-3 py-2 text-right text-sm transition-all duration-200"
                  >
                    {option.icon && (
                      <option.icon
                        size={18}
                        className={`mt-0.5 flex-shrink-0 transition-colors ${
                          value === option.value
                            ? "text-primary"
                            : "text-text-muted group-hover:text-text-primary"
                        }`}
                      />
                    )}
                    <div className="flex flex-col gap-0.5">
                      <span
                        className={`${
                          value === option.value
                            ? "font-medium text-primary"
                            : "text-text-primary"
                        }`}
                      >
                        {option.label}
                      </span>
                      {option.additionalInfo && (
                        <span
                          className={`text-xs ${
                            option.additionalInfoColor || "text-text-muted"
                          }`}
                        >
                          {option.additionalInfo}
                        </span>
                      )}
                    </div>
                  </button>

                  {renderActions && (
                    <div
                      className="flex-shrink-0 pl-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {renderActions(option)}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="px-3 py-8 text-center text-xs text-text-muted">
                {searchable && searchQuery
                  ? "نتیجه‌ای یافت نشد"
                  : "گزینه‌ای موجود نیست"}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
