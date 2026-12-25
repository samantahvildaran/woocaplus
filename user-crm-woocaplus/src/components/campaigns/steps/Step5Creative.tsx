"use client";
import Button from "@/components/ui/Button";

import React, { useState } from "react";
import { Upload, X } from "lucide-react";

interface Step5Props {
  creative: {
    title: string;
    description: string;
    budget: string;
    image: File | null;
  };
  setCreative: (val: any) => void;
}

export default function Step5Creative({ creative, setCreative }: Step5Props) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  if (!creative || typeof setCreative !== "function") {
    return (
      <div className="p-8 text-center text-danger">
        خطا: Props به درستی ارسال نشده است
      </div>
    );
  }

  const formatNumber = (value: string) => {
    const num = value.replace(/\D/g, "");
    return num.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  const handleBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatNumber(e.target.value);
    setCreative({ ...creative, budget: formatted });
  };

  const handleImageChange = (file: File | null) => {
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      alert("حجم فایل نباید بیشتر از 2 مگابایت باشد");
      return;
    }

    if (!["image/jpeg", "image/png", "image/jpg"].includes(file.type)) {
      alert("فقط فایل‌های JPG و PNG مجاز هستند");
      return;
    }

    setCreative({ ...creative, image: file });

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageChange(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleImageChange(e.target.files[0]);
    }
  };

  const removeImage = () => {
    setCreative({ ...creative, image: null });
    setImagePreview(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="bg-bg-panel p-8 rounded-2xl border border-border-panel shadow-sm space-y-6">
        <h2 className="text-xl font-bold border-b border-border-row pb-4 mb-4 text-text-primary">
          محتوای تبلیغ
        </h2>
        <div>
          <label className="block text-sm font-bold mb-2 text-text-primary">
            عنوان تبلیغ
          </label>
          <input
            type="text"
            value={creative.title}
            onChange={(e) =>
              setCreative({ ...creative, title: e.target.value })
            }
            className="w-full p-3 rounded-xl border border-border-base bg-bg-page focus:border-brand-700 outline-none text-text-primary transition-all"
            placeholder="عنوان جذاب بنویسید..."
          />
        </div>
        <div>
          <label className="block text-sm font-bold mb-2 text-text-primary">
            متن توضیحات
          </label>
          <textarea
            value={creative.description}
            onChange={(e) =>
              setCreative({ ...creative, description: e.target.value })
            }
            className="w-full p-3 rounded-xl border border-border-base bg-bg-page focus:border-brand-700 outline-none h-32 resize-none text-text-primary transition-all"
            placeholder="توضیحات تکمیلی کمپین..."
          ></textarea>
        </div>
        <div>
          <label className="block text-sm font-bold mb-2 text-text-primary">
            بودجه روزانه (تومان)
          </label>
          <input
            type="text"
            value={creative.budget}
            onChange={handleBudgetChange}
            className="w-full p-3 rounded-xl border border-border-base bg-bg-page focus:border-brand-700 outline-none text-text-primary transition-all text-left dir-ltr"
            placeholder="1,000,000"
          />
          {creative.budget && (
            <p className="text-xs text-text-muted mt-2">
              معادل: {creative.budget.replace(/,/g, "")} تومان
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-bold mb-2 text-text-primary">
            بارگذاری تصویر بنر
          </label>
          {!imagePreview ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                dragActive
                  ? "border-brand bg-brand/5"
                  : "border-border-base hover:bg-bg-panel-alt hover:border-brand-700/30"
              }`}
            >
              <input
                type="file"
                id="image-upload"
                className="hidden"
                accept="image/jpeg,image/png,image/jpg"
                onChange={handleFileInput}
              />
              <label
                htmlFor="image-upload"
                className="cursor-pointer flex flex-col items-center w-full"
              >
                <Upload className="w-10 h-10 mb-2 text-text-muted" />
                <span className="text-sm font-medium text-text-muted">
                  برای انتخاب تصویر کلیک کنید یا فایل را اینجا رها کنید
                </span>
                <span className="text-xs mt-1 text-text-subtle">
                  JPG, PNG (Max 2MB)
                </span>
              </label>
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden border-2 border-border-base">
              <img
                src={imagePreview}
                alt="Preview"
                className="w-full h-64 object-cover"
              />
              <Button type="button" onClick={removeImage} variant="ghost" hideIcon className="absolute top-2 right-2 p-2" size="icon">
                <X size={18} />
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-bold text-text-primary">پیش‌نمایش</h2>
        <div className="bg-bg-panel border border-border-panel rounded-2xl p-4 w-full max-w-sm mx-auto shadow-sm">
          <div className="aspect-video bg-bg-panel-alt rounded-lg mb-3 flex items-center justify-center text-text-muted overflow-hidden">
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="Preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm">تصویر</span>
            )}
          </div>
          <div className="space-y-2">
            {creative.title ? (
              <h3 className="font-bold text-text-primary line-clamp-2">
                {creative.title}
              </h3>
            ) : (
              <div className="h-4 w-3/4 bg-bg-panel-alt rounded"></div>
            )}
            {creative.description ? (
              <p className="text-sm text-text-muted line-clamp-2">
                {creative.description}
              </p>
            ) : (
              <>
                <div className="h-3 w-full bg-bg-panel-hard rounded"></div>
                <div className="h-3 w-2/3 bg-bg-panel-hard rounded"></div>
              </>
            )}
          </div>
          <div className="mt-4 flex justify-between items-center">
            {creative.budget ? (
              <div className="bg-brand text-white px-4 py-2 rounded-lg text-sm font-bold">
                بودجه: {creative.budget} تومان
              </div>
            ) : (
              <div className="h-8 w-32 bg-brand-700 rounded-lg opacity-20"></div>
            )}
          </div>
        </div>
        <div className="bg-color-info/10 text-color-info p-4 rounded-xl text-sm leading-relaxed border border-color-info/20">
          <strong>نکته:</strong> پس از ثبت نهایی، کمپین شما وارد مرحله بررسی شده
          و پس از تایید (معمولاً کمتر از ۲ ساعت) فعال خواهد شد.
        </div>
      </div>
    </div>
  );
}
