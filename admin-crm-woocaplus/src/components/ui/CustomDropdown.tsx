// components/ui/CustomDropdown.tsx
"use client";

import { useState, useRef, useEffect } from "react";
import { LucideIcon, ChevronDown, Search } from "lucide-react";

export interface DropdownOption {
  value: string;
  label: string;
  icon?: LucideIcon;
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
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  disabled?: boolean;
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
  searchValue = "",
  onSearchChange,
  disabled = false,
}: CustomDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchValue);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((option) => option.value === value);

  const filteredOptions =
    searchable && localSearch
      ? options.filter((option) =>
          option.label.toLowerCase().includes(localSearch.toLowerCase()),
        )
      : options;

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newSearch = e.target.value;
    setLocalSearch(newSearch);
    onSearchChange?.(newSearch);
  };

  useEffect(() => {
    setLocalSearch(searchValue);
  }, [searchValue]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {label && (
        <label className="mb-1.5 block text-right text-xs font-medium text-gray-700 dark:text-gray-400">
          {label}
          {required && <span className="mr-1 text-red-500">*</span>}
        </label>
      )}

      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-right text-sm outline-none transition-all duration-200 ${
          isOpen
            ? "border-[#3b82f6] ring-4 ring-[#3b82f6]/10"
            : "border-gray-200 hover:border-[#3b82f6]/50 dark:border-[#2a2a2a] dark:hover:border-[#3b82f6]/50"
        } bg-white text-gray-900 dark:bg-[#0f0f0f] dark:text-white ${
          disabled ? "cursor-not-allowed opacity-60" : ""
        }`}
      >
        {selectedOption ? (
          <div className="flex items-center gap-2">
            {selectedOption.icon && (
              <selectedOption.icon size={16} className="text-[#3b82f6]" />
            )}
            <span>{selectedOption.label}</span>
          </div>
        ) : (
          <span className="text-gray-400 dark:text-gray-500">{placeholder}</span>
        )}
        <ChevronDown
          className={`h-4 w-4 text-gray-400 transition-transform duration-300 ease-in-out ${
            isOpen ? "rotate-180 text-[#3b82f6]" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-2 max-h-60 w-full overflow-hidden rounded-xl border border-gray-200 bg-white p-1 shadow-xl shadow-blue-500/10 animate-in fade-in zoom-in-95 slide-in-from-top-2 duration-200 dark:border-[#2a2a2a] dark:bg-[#161616] dark:shadow-black/40">
          {searchable && (
            <div className="border-b border-gray-100 p-2 dark:border-[#2a2a2a]">
              <div className="relative">
                <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={localSearch}
                  onChange={handleSearchChange}
                  placeholder="جستجو..."
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 pr-10 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20 dark:border-[#2a2a2a] dark:bg-[#0a0a0a] dark:text-white dark:placeholder:text-gray-500"
                />
              </div>
            </div>
          )}

          <div className="max-h-56 overflow-y-auto">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setIsOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-right text-sm transition-all duration-200 ${
                    value === option.value
                      ? "bg-[#3b82f6]/15 font-medium text-[#3b82f6]"
                      : "text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-[#1e1e1e]"
                  }`}
                >
                  {option.icon && (
                    <option.icon
                      size={18}
                      className={
                        value === option.value
                          ? "text-[#3b82f6]"
                          : "text-gray-400 dark:text-gray-500"
                      }
                    />
                  )}
                  <span>{option.label}</span>
                </button>
              ))
            ) : (
              <div className="px-3 py-8 text-center text-xs text-gray-500 dark:text-gray-400">
                گزینه‌ای یافت نشد
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
