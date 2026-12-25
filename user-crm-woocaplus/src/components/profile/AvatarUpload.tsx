"use client";
import Button from "@/components/ui/Button";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Camera, Loader2 } from "lucide-react";
import { auth } from "@/lib/auth";
import { getProfile } from "@/lib/auth-api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";
const BACKEND_ORIGIN = API_URL.replace(/\/api$/, ""); // "http://localhost:3000"
const DEFAULT_AVATAR = "/default-avatar/user.svg";

export default function AvatarUpload() {
  const [avatarUrl, setAvatarUrl] = useState<string>(DEFAULT_AVATAR);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const profile = await getProfile();
        if (profile?.avatar) {
          // اگر avatar یک مسیر نسبی (با / شروع شود) است، آدرس کامل بسازید
          const avatarPath = profile.avatar.startsWith("/")
            ? `${BACKEND_ORIGIN}${profile.avatar}`
            : profile.avatar;
          setAvatarUrl(avatarPath);
        }
      } catch {}
    })();
  }, []);

  const MAX_SIZE = 100 * 1024; // 100KB

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_SIZE) {
      setError("حجم فایل زیاد است. حداکثر حجم مجاز ۱۰۰ کیلوبایت است.");
      e.target.value = "";
      return;
    }

    // پیش‌نمایش محلی
    const reader = new FileReader();
    reader.onload = (e) => setAvatarUrl(e.target?.result as string);
    reader.readAsDataURL(file);

    setUploading(true);
    setError("");
    try {
      const token = auth.getAccessToken();
      const formData = new FormData();
      formData.append("avatar", file);

      const res = await fetch(`${API_URL}/users/avatar`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "خطا در آپلود");
      }

      const data = await res.json();
      // data.avatarUrl = "/uploads/avatars/...", پس آدرس کامل را ذخیره کنید
      const fullUrl = data.avatarUrl.startsWith("/")
        ? `${BACKEND_ORIGIN}${data.avatarUrl}`
        : data.avatarUrl;
      setAvatarUrl(fullUrl);
    } catch (err: any) {
      setError(err.message || "آپلود ناموفق");
      setAvatarUrl(DEFAULT_AVATAR);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <div className="relative group w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 border-border-base bg-bg-panel-alt shadow-sm">
        <Image
          src={avatarUrl}
          alt="تصویر پروفایل"
          fill
          className="object-cover"
          unoptimized // در صورت نیاز، زیرا دامنه متفاوت است
        />
        {uploading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Loader2 className="h-6 w-6 text-white animate-spin" />
          </div>
        )}
        <Button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} variant="primary" hideIcon className="absolute inset-0 flex items-center justify-center opacity-0">
          <Camera className="h-6 w-6 text-white" />
        </Button>
      </div>

      <div className="text-center sm:text-right">
        <p className="text-sm font-semibold text-text-primary">تصویر پروفایل</p>
        <p className="text-xs text-text-muted mt-1">
          فرمت‌های JPG، PNG یا WebP (حداکثر ۱۰۰ کیلوبایت)
        </p>
        {error && <p className="text-xs text-danger mt-1">{error}</p>}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>
    </div>
  );
}
