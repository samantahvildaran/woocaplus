"use client";
import Button from "@/components/ui/Button";

import { use } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Calendar,
  Clock,
  Eye,
  Share2,
  Bookmark,
  ThumbsUp,
  MessageCircle,
  Facebook,
  Twitter,
  Linkedin,
  Link as LinkIcon,
  ChevronRight,
  User,
  Tag,
  Play,
  Video,
} from "lucide-react";
import { solutionsData } from "@/data/solutionsData";
import ReactMarkdown from "react-markdown";
import { THEME_COLORS } from "@/constants/themeColors";

const toFa = (n: number) => n.toLocaleString("fa-IR");

export default function SolutionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const article = solutionsData.find((s) => s.id === id);

  if (!article) {
    notFound();
  }

  const relatedArticles = solutionsData
    .filter((s) => s.category === article.category && s.id !== article.id)
    .slice(0, 3);

  const categoryBadge = (cat: string) => {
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

  return (
    <div className="min-h-screen bg-bg-page">
      <div
        className={`relative h-[400px] w-full overflow-hidden bg-gradient-to-br from-[${THEME_COLORS.brand800}]/20 to-[${THEME_COLORS.brand800}]/5`}
      >
        <Image
          src={article.image}
          alt={article.title}
          fill
          className="object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg-page via-bg-page/50 to-transparent" />

        <div className="relative mx-auto flex h-full max-w-4xl flex-col justify-end p-6 pb-12">
          <div className="mb-4 flex items-center gap-2 text-sm text-text-muted">
            <Link
              href="/sales/solutions"
              className={`transition-colors hover:text-[${THEME_COLORS.brand800}]`}
            >
              راهکارهای فروش
            </Link>
            <ChevronRight size={16} />
            <span className={categoryBadge(article.category)}>
              {article.category}
            </span>
          </div>

          <h1 className="mb-4 text-3xl font-bold text-text-primary sm:text-4xl">
            {article.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-text-muted">
            <div className="flex items-center gap-2">
              <Image
                src={article.authorAvatar}
                alt={article.author}
                width={40}
                height={40}
                className={`rounded-full ring-2 ring-[${THEME_COLORS.brand800}]/20`}
              />
              <div>
                <p className="font-medium text-text-primary">
                  {article.author}
                </p>
                <p className="text-xs">{article.publishedAt}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Clock size={16} />
              <span>
                {article.type === "video"
                  ? `${toFa(article.duration || 0)} دقیقه`
                  : `${toFa(article.readTime)} دقیقه مطالعه`}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <Eye size={16} />
              <span>{toFa(article.views)} بازدید</span>
            </div>
            {article.type === "video" && (
              <span
                className={`flex items-center gap-1 rounded-full bg-[${THEME_COLORS.danger}] px-2.5 py-1 text-xs font-medium text-white`}
              >
                <Video size={12} />
                ویدیو
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-8xl p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="rounded-2xl border border-border-base bg-bg-panel p-6 shadow-sm sm:p-8">
              <div
                className={`mb-8 rounded-xl border-r-4 border-[${THEME_COLORS.brand800}] bg-[${THEME_COLORS.brand800}]/5 p-4`}
              >
                <p className="text-lg leading-relaxed text-text-secondary">
                  {article.excerpt}
                </p>
              </div>

              {article.type === "video" && (
                <div className="mb-8">
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
                    <div className="absolute inset-0">
                      <Image
                        src={article.image}
                        alt={article.title}
                        fill
                        className="object-cover opacity-40"
                      />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Button variant="primary" hideIcon className="group flex h-20 w-20 items-center justify-center">
                        <Play
                          size={32}
                          className={`mr-[-4px] text-[${THEME_COLORS.brand800}]`}
                          fill="currentColor"
                        />
                      </Button>
                    </div>
                    <div className="absolute bottom-4 left-4 rounded-lg bg-black/70 px-3 py-2 text-sm font-medium text-white">
                      {toFa(article.duration || 0)} دقیقه
                    </div>
                  </div>

                  <div className="mt-6 rounded-xl border border-border-base bg-bg-page p-6">
                    <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-text-primary">
                      <Video
                        size={20}
                        className={`text-[${THEME_COLORS.brand800}]`}
                      />
                      درباره این ویدیو
                    </h2>
                    <p className="mb-4 text-sm leading-7 text-text-secondary">
                      {article.excerpt}
                    </p>
                    {article.tags && article.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {article.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-lg border border-border-base bg-bg-panel px-3 py-1 text-xs text-text-muted"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="prose prose-lg max-w-none">
                <ReactMarkdown
                  components={{
                    h1: ({ children }) => (
                      <h1 className="mb-4 mt-8 text-3xl font-bold text-text-primary">
                        {children}
                      </h1>
                    ),
                    h2: ({ children }) => (
                      <h2 className="mb-3 mt-6 text-2xl font-bold text-text-primary">
                        {children}
                      </h2>
                    ),
                    h3: ({ children }) => (
                      <h3 className="mb-2 mt-4 text-xl font-bold text-text-primary">
                        {children}
                      </h3>
                    ),
                    p: ({ children }) => (
                      <p className="mb-4 leading-relaxed text-text-secondary">
                        {children}
                      </p>
                    ),
                    ul: ({ children }) => (
                      <ul className="mb-4 mr-6 list-disc space-y-2 text-text-secondary">
                        {children}
                      </ul>
                    ),
                    ol: ({ children }) => (
                      <ol className="mb-4 mr-6 list-decimal space-y-2 text-text-secondary">
                        {children}
                      </ol>
                    ),
                    li: ({ children }) => (
                      <li className="leading-relaxed">{children}</li>
                    ),
                    strong: ({ children }) => (
                      <strong className="font-bold text-text-primary">
                        {children}
                      </strong>
                    ),
                    blockquote: ({ children }) => (
                      <blockquote
                        className={`my-4 border-r-4 border-[${THEME_COLORS.brand800}] bg-[${THEME_COLORS.brand800}]/5 p-4 italic text-text-secondary`}
                      >
                        {children}
                      </blockquote>
                    ),
                  }}
                >
                  {article.content}
                </ReactMarkdown>
              </div>

              {article.tags &&
                article.tags.length > 0 &&
                article.type !== "video" && (
                  <div className="mt-8 border-t border-border-base pt-6">
                    <div className="flex items-center gap-2">
                      <Tag size={18} className="text-text-muted" />
                      <span className="text-sm font-medium text-text-muted">
                        برچسب‌ها:
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {article.tags.map((tag) => (
                        <span
                          key={tag}
                          className={`rounded-lg border border-border-base bg-bg-page px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:border-[${THEME_COLORS.brand800}] hover:text-[${THEME_COLORS.brand800}]`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border-base pt-6">
                <div className="flex items-center gap-2">
                  <Button className={`flex items-center gap-2 rounded-xl border border-border-base bg-bg-page px-4 py-2 text-sm font-medium text-text-secondary transition-all hover:border-[${THEME_COLORS.brand800}] hover:text-[${THEME_COLORS.brand800}]`} variant="secondary" hideIcon>
                    <ThumbsUp size={18} />
                    <span>پسندیدم</span>
                  </Button>
                  <Button className={`flex items-center gap-2 rounded-xl border border-border-base bg-bg-page px-4 py-2 text-sm font-medium text-text-secondary transition-all hover:border-[${THEME_COLORS.brand800}] hover:text-[${THEME_COLORS.brand800}]`} variant="secondary" hideIcon>
                    <Bookmark size={18} />
                    <span>ذخیره</span>
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-text-muted">
                    اشتراک‌گذاری:
                  </span>
                  <Button className={`flex h-9 w-9 items-center justify-center rounded-xl border border-border-base bg-bg-page text-text-secondary transition-all hover:border-[${THEME_COLORS.brand800}] hover:text-[${THEME_COLORS.brand800}]`} variant="secondary" hideIcon>
                    <Facebook size={18} />
                  </Button>
                  <Button className={`flex h-9 w-9 items-center justify-center rounded-xl border border-border-base bg-bg-page text-text-secondary transition-all hover:border-[${THEME_COLORS.brand800}] hover:text-[${THEME_COLORS.brand800}]`} variant="secondary" hideIcon>
                    <Twitter size={18} />
                  </Button>
                  <Button className={`flex h-9 w-9 items-center justify-center rounded-xl border border-border-base bg-bg-page text-text-secondary transition-all hover:border-[${THEME_COLORS.brand800}] hover:text-[${THEME_COLORS.brand800}]`} variant="secondary" hideIcon>
                    <Linkedin size={18} />
                  </Button>
                  <Button className={`flex h-9 w-9 items-center justify-center rounded-xl border border-border-base bg-bg-page text-text-secondary transition-all hover:border-[${THEME_COLORS.brand800}] hover:text-[${THEME_COLORS.brand800}]`} variant="secondary" hideIcon>
                    <LinkIcon size={18} />
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-border-base bg-bg-panel p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <Image
                  src={article.authorAvatar}
                  alt={article.author}
                  width={80}
                  height={80}
                  className={`rounded-full ring-2 ring-[${THEME_COLORS.brand800}]/20`}
                />
                <div className="flex-1">
                  <h3 className="mb-1 text-lg font-bold text-text-primary">
                    {article.author}
                  </h3>
                  <p className="mb-3 text-sm text-text-secondary">
                    {article.authorBio}
                  </p>
                  <Link
                    href={`/authors/${article.id}`}
                    className={`inline-flex items-center gap-1 text-sm font-medium text-[${THEME_COLORS.brand800}] hover:underline`}
                  >
                    <User size={16} />
                    <span>مشاهده پروفایل</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="sticky top-6 space-y-6">
              {relatedArticles.length > 0 && (
                <div className="rounded-2xl border border-border-base bg-bg-panel p-5 shadow-sm">
                  <h3 className="mb-4 text-lg font-bold text-text-primary">
                    مقالات مرتبط
                  </h3>
                  <div className="space-y-4">
                    {relatedArticles.map((related) => (
                      <Link
                        key={related.id}
                        href={`/sales/solutions/${related.id}`}
                        className="group block"
                      >
                        <div className="flex gap-3">
                          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg">
                            <Image
                              src={related.image}
                              alt={related.title}
                              fill
                              className="object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            {related.type === "video" && (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90">
                                  <Play
                                    size={14}
                                    className={`mr-[-2px] text-[${THEME_COLORS.brand800}]`}
                                    fill="currentColor"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                          <div className="flex-1">
                            <h4
                              className={`mb-1 text-sm font-medium text-text-primary line-clamp-2 group-hover:text-[${THEME_COLORS.brand800}]`}
                            >
                              {related.title}
                            </h4>
                            <div className="flex items-center gap-2 text-xs text-text-muted">
                              <Clock size={12} />
                              <span>
                                {related.type === "video"
                                  ? `${toFa(related.duration || 0)} دقیقه`
                                  : `${toFa(related.readTime)} دقیقه`}
                              </span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <Link
                href="/sales/solutions"
                className={`flex items-center justify-center gap-2 rounded-2xl border border-border-base bg-bg-panel px-4 py-3 text-sm font-medium text-text-secondary transition-all hover:border-[${THEME_COLORS.brand800}] hover:text-[${THEME_COLORS.brand800}]`}
              >
                <ArrowRight size={18} />
                <span>بازگشت به لیست مقالات</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
