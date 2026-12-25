"use client";
import Button from "@/components/ui/Button";

import { useMemo, useState, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  ListFilter,
  TrendingUp,
  Target,
  Zap,
  BarChart3,
  FileText,
  Calendar,
  User,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Play,
  Video,
} from "lucide-react";
import CustomDropdown, { DropdownOption } from "@/components/ui/CustomDropdown";
import { SkeletonList } from "@/components/ui/Skeleton";
import { solutionsData, type SolutionCategory } from "@/data/solutionsData";
import { THEME_COLORS } from "@/constants/themeColors";

const toFa = (n: number) => n.toLocaleString("fa-IR");

const categoryOptions: DropdownOption[] = [
  { value: "همه", label: "دسته‌بندی: همه", icon: ListFilter },
  { value: "افزایش فروش", label: "افزایش فروش", icon: TrendingUp },
  { value: "جذب مشتری", label: "جذب مشتری", icon: Target },
  { value: "وفادارسازی", label: "وفادارسازی", icon: Zap },
  { value: "بازاریابی", label: "بازاریابی", icon: BarChart3 },
  { value: "استراتژی فروش", label: "استراتژی فروش", icon: FileText },
  { value: "تجربه مشتری", label: "تجربه مشتری", icon: User },
];

const typeOptions: DropdownOption[] = [
  { value: "همه", label: "نوع: همه", icon: ListFilter },
  { value: "article", label: "مقاله", icon: FileText },
  { value: "video", label: "ویدیو", icon: Video },
];

export default function SalesSolutionsPage() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [category, setCategory] = useState<SolutionCategory | "همه">("همه");
  const [contentType, setContentType] = useState<"همه" | "article" | "video">(
    "همه",
  );
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 8;

  useEffect(() => {
    setIsSearching(true);
    const t = setTimeout(() => {
      setDebouncedQ(q);
      setIsSearching(false);
    }, 400);
    return () => clearTimeout(t);
  }, [q]);

  const filteredData = useMemo(() => {
    const qn = debouncedQ.trim().toLowerCase();
    return solutionsData.filter((r) => {
      if (category !== "همه" && r.category !== category) return false;
      if (contentType !== "همه" && r.type !== contentType) return false;
      const hay = `${r.title} ${r.excerpt} ${r.author}`.toLowerCase();
      return !qn || hay.includes(qn);
    });
  }, [debouncedQ, category, contentType]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const paginatedData = filteredData.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  useEffect(() => {
    setCurrentPage((p) => Math.min(Math.max(1, p), totalPages));
  }, [totalPages]);

  const categoryBadge = (cat: SolutionCategory) => {
    const base = "rounded-full px-3 py-1.5 text-xs font-medium";
    if (cat === "افزایش فروش")
      return `${base} bg-[${THEME_COLORS.success}]/10 text-[${THEME_COLORS.success}]`;
    if (cat === "جذب مشتری")
      return `${base} bg-[${THEME_COLORS.brand800}]/10 text-[${THEME_COLORS.brand800}]`;
    if (cat === "وفادارسازی")
      return `${base} bg-[${THEME_COLORS.accent500}]/10 text-[${THEME_COLORS.accent500}]`;
    if (cat === "بازاریابی")
      return `${base} bg-[${THEME_COLORS.info}]/10 text-[${THEME_COLORS.info}]`;
    if (cat === "استراتژی فروش")
      return `${base} bg-[${THEME_COLORS.warn}]/10 text-[${THEME_COLORS.warn}]`;
    return `${base} bg-[${THEME_COLORS.danger}]/10 text-[${THEME_COLORS.danger}]`;
  };

  const featuredArticles = solutionsData.filter((s) => s.featured).slice(0, 3);

  return (
    <div className="min-h-screen bg-bg-page p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <PageHeader
          title="راهکارهای فروش ما"
          subtitle="مطالب و راهنماهای کاربردی برای افزایش فروش و بهبود کسب‌وکار"
          actions={
            <>
              <Button href="/sales/solutions/new-video" variant="primary" icon={Video}>
                ویدیو جدید
              </Button>
              <Button href="/sales/solutions/new" variant="primary" icon={Plus}>
                مقاله جدید
              </Button>
            </>
          }
        />

        {featuredArticles.length > 0 && (
          <div className="rounded-2xl border border-border-base bg-bg-panel p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg bg-[${THEME_COLORS.brand800}]/10`}
              >
                <TrendingUp
                  size={18}
                  className={`text-[${THEME_COLORS.brand800}]`}
                />
              </div>
              <h2 className="text-lg font-bold text-text-primary">
                مقالات ویژه
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {featuredArticles.map((article) => (
                <Link
                  key={article.id}
                  href={`/sales/solutions/${article.id}`}
                  className={`group overflow-hidden rounded-xl border border-border-base bg-bg-page transition-all hover:border-[${THEME_COLORS.brand800}] hover:shadow-lg`}
                >
                  <div className="relative h-40 w-full overflow-hidden">
                    <Image
                      src={article.image}
                      alt={article.title}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    {article.type === "video" && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 shadow-lg transition-transform group-hover:scale-110">
                          <Play
                            size={24}
                            className={`mr-[-2px] text-[${THEME_COLORS.brand800}]`}
                            fill="currentColor"
                          />
                        </div>
                      </div>
                    )}
                    <div className="absolute bottom-3 right-3 flex items-center gap-2">
                      {article.type === "video" && (
                        <span
                          className={`flex items-center gap-1 rounded-full bg-[${THEME_COLORS.danger}] px-2 py-1 text-xs font-medium text-white`}
                        >
                          <Video size={12} />
                          ویدیو
                        </span>
                      )}
                      <span className={categoryBadge(article.category)}>
                        {article.category}
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3
                      className={`mb-2 font-bold text-text-primary line-clamp-2 group-hover:text-[${THEME_COLORS.brand800}]`}
                    >
                      {article.title}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-text-muted">
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {article.type === "video"
                          ? toFa(article.duration || 0)
                          : toFa(article.readTime)}{" "}
                        دقیقه
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye size={12} />
                        {toFa(article.views)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-border-base bg-bg-panel p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="relative">
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="جستجو در عنوان، محتوا یا نویسنده..."
                className={`h-11 w-full rounded-2xl border border-border-base bg-bg-page pr-4 pl-11 text-sm text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-[${THEME_COLORS.brand800}] focus:ring-4 focus:ring-[${THEME_COLORS.brand800}]/10`}
              />
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted"
              />
            </div>
            <CustomDropdown
              options={categoryOptions}
              value={category}
              onChange={(v) => setCategory(v as SolutionCategory | "همه")}
              placeholder="دسته‌بندی"
            />
            <CustomDropdown
              options={typeOptions}
              value={contentType}
              onChange={(v) => setContentType(v as "همه" | "article" | "video")}
              placeholder="نوع محتوا"
            />
          </div>
        </div>

        <div className="space-y-4">
          {isSearching ? (
            <SkeletonList rows={6} className="min-h-[400px] rounded-2xl border border-border-base bg-bg-panel p-4" />
          ) : paginatedData.length === 0 ? (
            <div className="flex min-h-[400px] items-center justify-center rounded-2xl border border-border-base bg-bg-panel">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-bg-panel-alt">
                  <FileText size={32} className="text-text-muted" />
                </div>
                <p className="text-sm font-medium text-text-primary">
                  محتوایی یافت نشد
                </p>
                <p className="text-xs text-text-muted">
                  فیلتر خود را تغییر دهید یا محتوای جدیدی ایجاد کنید
                </p>
              </div>
            </div>
          ) : (
            paginatedData.map((article) => (
              <Link
                key={article.id}
                href={`/sales/solutions/${article.id}`}
                className={`group block overflow-hidden rounded-2xl border border-border-base bg-bg-panel shadow-sm transition-all hover:border-[${THEME_COLORS.brand800}] hover:shadow-lg`}
              >
                <div className="flex flex-col gap-4 p-5 sm:flex-row">
                  <div className="relative h-48 w-full shrink-0 overflow-hidden rounded-xl bg-bg-page sm:h-36 sm:w-64">
                    <Image
                      src={article.image}
                      alt={article.title}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {article.type === "video" && (
                      <>
                        <div className="absolute inset-0 bg-black/20" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 shadow-lg transition-transform group-hover:scale-110">
                            <Play
                              size={20}
                              className={`mr-[-2px] text-[${THEME_COLORS.brand800}]`}
                              fill="currentColor"
                            />
                          </div>
                        </div>
                        <div className="absolute bottom-2 left-2 rounded-md bg-black/70 px-2 py-1 text-xs font-medium text-white">
                          {toFa(article.duration || 0)} دقیقه
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col">
                    <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          {article.type === "video" && (
                            <span
                              className={`flex items-center gap-1 rounded-full bg-[${THEME_COLORS.danger}] px-2 py-1 text-xs font-medium text-white`}
                            >
                              <Video size={12} />
                              ویدیو
                            </span>
                          )}
                          <span className={categoryBadge(article.category)}>
                            {article.category}
                          </span>
                        </div>
                        <h3
                          className={`mt-2 text-lg font-bold text-text-primary line-clamp-2 group-hover:text-[${THEME_COLORS.brand800}]`}
                        >
                          {article.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          title="ویرایش"
                          aria-label="ویرایش"
                          onClick={(e) => {
                            e.preventDefault();
                            console.log("Edit", article.id);
                          }}
                          variant="pending"
                          size="icon"
                          icon={Edit3}
                        />
                        <Button
                          type="button"
                          title="حذف"
                          aria-label="حذف"
                          onClick={(e) => {
                            e.preventDefault();
                            console.log("Delete", article.id);
                          }}
                          variant="danger"
                          size="icon"
                          icon={Trash2}
                        />
                      </div>
                    </div>

                    <p className="mb-4 text-sm text-text-secondary line-clamp-2">
                      {article.excerpt}
                    </p>

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-border-base pt-4">
                      <div className="flex items-center gap-2">
                        <Image
                          src={article.authorAvatar}
                          alt={article.author}
                          width={32}
                          height={32}
                          className={`rounded-full ring-2 ring-[${THEME_COLORS.brand800}]/20`}
                        />
                        <div>
                          <p className="text-xs text-text-muted">نویسنده</p>
                          <p className="text-sm font-medium text-text-primary">
                            {article.author}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={14} />
                          <span>{article.publishedAt}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock size={14} />
                          <span>
                            {article.type === "video"
                              ? `${toFa(article.duration || 0)} دقیقه`
                              : `${toFa(article.readTime)} دقیقه مطالعه`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Eye size={14} />
                          <span>{toFa(article.views)} بازدید</span>
                        </div>
                      </div>

                      <div
                        className={`flex items-center gap-1.5 text-sm font-medium text-[${THEME_COLORS.brand800}]`}
                      >
                        <span>
                          {article.type === "video"
                            ? "مشاهده ویدیو"
                            : "مطالعه بیشتر"}
                        </span>
                        <ArrowUpRight size={16} />
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>

        {filteredData.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-border-base bg-bg-panel px-6 py-4 sm:flex-row">
            <p className="text-sm text-text-muted">
              نمایش{" "}
              <span className="font-medium text-text-primary">
                {toFa((currentPage - 1) * pageSize + 1)}
              </span>{" "}
              تا{" "}
              <span className="font-medium text-text-primary">
                {toFa(Math.min(currentPage * pageSize, filteredData.length))}
              </span>{" "}
              از{" "}
              <span className="font-medium text-text-primary">
                {toFa(filteredData.length)}
              </span>{" "}
              محتوا
            </p>
            <div className="flex items-center gap-2">
              <Button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage <= 1} className={`flex h-10 w-10 items-center justify-center rounded-xl border border-border-base bg-bg-page text-text-secondary transition-all hover:border-[${THEME_COLORS.brand800}] hover:bg-[${THEME_COLORS.brand800}]/5 hover:text-[${THEME_COLORS.brand800}] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border-base disabled:hover:bg-bg-page disabled:hover:text-text-secondary`} variant="secondary" hideIcon>
                <ChevronRight size={18} />
              </Button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let pageNumber: number;
                  if (totalPages <= 5) {
                    pageNumber = i + 1;
                  } else if (currentPage <= 3) {
                    pageNumber = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNumber = totalPages - 4 + i;
                  } else {
                    pageNumber = currentPage - 2 + i;
                  }

                  return (
                    <button key={pageNumber} onClick={() => setCurrentPage(pageNumber)} className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-medium transition-all ${ currentPage === pageNumber ? `bg-[${THEME_COLORS.brand800}] text-white shadow-[0_12px_30px_-18px_rgba(36,84,62,0.35)]` : `border border-border-base bg-bg-page text-text-secondary hover:border-[${THEME_COLORS.brand800}] hover:bg-[${THEME_COLORS.brand800}]/5 hover:text-[${THEME_COLORS.brand800}]` }`}>
                      {toFa(pageNumber)}
                    </button>
                  );
                })}
              </div>

              <Button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1)) } disabled={currentPage >= totalPages} className={`flex h-10 w-10 items-center justify-center rounded-xl border border-border-base bg-bg-page text-text-secondary transition-all hover:border-[${THEME_COLORS.brand800}] hover:bg-[${THEME_COLORS.brand800}]/5 hover:text-[${THEME_COLORS.brand800}] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border-base disabled:hover:bg-bg-page disabled:hover:text-text-secondary`} variant="secondary" hideIcon>
                <ChevronLeft size={18} />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
