"use client";
import Button from "@/components/ui/Button";

import React, { useEffect, useRef, useState, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Components } from "react-markdown";
import {
  MessageCircle,
  Send,
  Clock,
  Sparkles,
  Menu,
  X,
  Plus,
  Trash2,
} from "lucide-react";
import { SkeletonList } from "@/components/ui/Skeleton";
import { auth } from "@/lib/auth";
import { normalizePersianError, woocaplusApi, type AiStatus } from "@/lib/woocaplus-api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

type Message = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  promptTokens?: number;
  completionTokens?: number;
  cost?: number;
  createdAt: string;
};

type Chat = {
  id: string;
  title: string;
  model: string;
  totalTokens: number;
  totalCost: number;
  updatedAt: string;
  messages?: Message[];
};

type Segment = {
  filters: {
    province?: string[];
    lastPurchaseDays?: number;
    tags?: string[];
  };
  count: number;
  summary?: string;
};

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mb-3 mt-4 text-lg font-bold text-white first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-2 mt-3 text-base font-bold text-white first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-2 mt-3 text-sm font-bold text-white first:mt-0">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="mb-2 leading-relaxed text-white/90 last:mb-0">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="mb-2 list-disc space-y-1 pr-5 text-white/90 last:mb-0">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-2 list-decimal space-y-1 pr-5 text-white/90 last:mb-0">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-bold text-white">{children}</strong>
  ),
  em: ({ children }) => <em className="italic text-white/80">{children}</em>,
  code: ({ children }) => (
    <code className="rounded-md bg-white/10 px-1.5 py-0.5 text-xs text-white/80">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="mb-2 overflow-x-auto rounded-lg bg-white/10 p-3 text-xs text-white/80 last:mb-0">
      {children}
    </pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-2 border-r-2 border-white/20 pr-3 text-white/70 last:mb-0">
      {children}
    </blockquote>
  ),
  a: ({ children, ...props }) => (
    <a
      {...props}
      target="_blank"
      rel="noopener noreferrer"
      className="text-blue-300 underline"
    >
      {children}
    </a>
  ),
  hr: () => <hr className="my-3 border-white/10" />,
};

export default function AiActionsPage() {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [segment, setSegment] = useState<Segment | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [loadingChats, setLoadingChats] = useState(true);
  const [usdRate, setUsdRate] = useState(60000);
  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const fetchChats = useCallback(async () => {
    try {
      const token = auth.getAccessToken();
      const res = await fetch(`${API_URL}/ai/chat`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setChats(data);
      }
    } catch (err) {
      console.error("Failed to fetch chats:", err);
    } finally {
      setLoadingChats(false);
    }
  }, []);

  const fetchMessages = useCallback(async (chatId: string) => {
    try {
      const token = auth.getAccessToken();
      const res = await fetch(`${API_URL}/ai/chat/${chatId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        setActiveChatId(chatId);
      }
    } catch (err) {
      console.error("Failed to fetch messages:", err);
    }
  }, []);

  const createNewChat = useCallback(async () => {
    try {
      const token = auth.getAccessToken();
      const res = await fetch(`${API_URL}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({ title: "چت جدید" }),
      });
      if (res.ok) {
        const newChat = await res.json();
        setChats((prev) => [newChat, ...prev]);
        setActiveChatId(newChat.id);
        setMessages([
          {
            id: "welcome",
            role: "assistant",
            content:
              "سلام! 👋 به دستیار هوشمند بازاریابی خوش آمدید. پیام بازاریابی خود را بنویسید تا سگمنت مناسب را برای شما آماده کنم.",
            createdAt: new Date().toISOString(),
          },
        ]);
        setSegment(null);
      }
    } catch (err) {
      console.error("Failed to create chat:", err);
    }
  }, []);

  const deleteChat = useCallback(
    async (chatId: string) => {
      try {
        const token = auth.getAccessToken();
        const res = await fetch(`${API_URL}/ai/chat/${chatId}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          setChats((prev) => prev.filter((c) => c.id !== chatId));
          if (activeChatId === chatId) {
            setActiveChatId(null);
            setMessages([]);
            setSegment(null);
          }
        }
      } catch (err) {
        console.error("Failed to delete chat:", err);
      }
    },
    [activeChatId],
  );

  async function send() {
    const text = input.trim();
    if (!text || busy || !aiStatus?.enabled || aiStatus.balance <= 0) return;

    let chatId = activeChatId;
    if (!chatId) {
      try {
        const token = auth.getAccessToken();
        const res = await fetch(`${API_URL}/ai/chat`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ title: text.substring(0, 50) }),
        });
        if (res.ok) {
          const newChat = await res.json();
          chatId = newChat.id;
          setChats((prev) => [newChat, ...prev]);
          setActiveChatId(chatId);
        } else {
          throw new Error("Failed to create chat");
        }
      } catch {
        setMessages((m) => [
          ...m,
          {
            id: "error",
            role: "assistant",
            content: "❌ خطا در ساخت چت جدید",
            createdAt: new Date().toISOString(),
          },
        ]);
        return;
      }
    }

    setBusy(true);
    setMessages((m) => [
      ...m,
      {
        id: Date.now().toString(),
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
      },
    ]);
    setInput("");

    try {
      const token = auth.getAccessToken();
      const res = await fetch(`${API_URL}/ai/chat/${chatId}/message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({ content: text }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const aiMessage = data.message;

      setMessages((m) => [
        ...m,
        {
          id: aiMessage.id,
          role: aiMessage.role,
          content: aiMessage.content,
          promptTokens: data.usage?.promptTokens,
          completionTokens: data.usage?.completionTokens,
          cost: data.usage?.cost,
          createdAt: aiMessage.createdAt,
        },
      ]);

      if (aiMessage.content.includes("تعداد مخاطبین")) {
        const countMatch = aiMessage.content.match(/تعداد مخاطبین:\s*([\d,]+)/);
        if (countMatch) {
          setSegment({
            filters: {},
            count: parseInt(countMatch[1].replace(/,/g, "")),
            summary: aiMessage.content,
          });
        }
      }

      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? {
                ...c,
                title: text.substring(0, 50),
                updatedAt: new Date().toISOString(),
              }
            : c,
        ),
      );
    } catch (err: any) {
      setMessages((m) => [
        ...m,
        {
          id: Date.now().toString(),
          role: "assistant",
          content: normalizePersianError(err, "خطا در ارتباط با سرور"),
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setBusy(false);
      setTimeout(scrollToBottom, 100);
    }
  }

  function scrollToBottom() {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    woocaplusApi.getAiStatus().then(setAiStatus).catch(() => setAiStatus(null));
  }, []);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    const fetchUsdRate = async () => {
      try {
        const token = auth.getAccessToken();
        const res = await fetch(`${API_URL}/ai/usd-rate`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.rate) setUsdRate(Number(data.rate));
        }
      } catch (err) {
        console.error("Failed to fetch USD rate:", err);
      }
    };
    fetchUsdRate();
  }, []);

  return (
    <div className="h-screen max-h-[90dvh] w-full overflow-hidden rounded-xl bg-bg-page">
      <div className="flex h-full">
        {/* Sidebar */}
        <aside
          className={[
            "fixed inset-y-0 right-0 z-50 m-2 w-80 transform rounded-xl border bg-bg-panel backdrop-blur-2xl transition-all duration-300 ease-out",
            "lg:relative lg:translate-x-0",
            sidebarOpen ? "translate-x-0" : "translate-x-full",
            "border-border-panel",
          ].join(" ")}
        >
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between border-b border-border-base p-6">
              <div className="flex items-center gap-3">
                <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-brand shadow-brand">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <div>
                  <span className="block text-sm font-bold text-text-primary">
                    دستیار هوشمند
                  </span>
                  <span className="block text-xs text-text-muted">
                    AI Assistant
                  </span>
                </div>
              </div>
              <Button onClick={() => setSidebarOpen(false)} variant="primary" hideIcon className="group p-2 lg:hidden">
                <X className="h-5 w-5 text-text-subtle transition-colors group-hover:text-brand" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  <Clock className="h-4 w-4" />
                  <span>تاریخچه گفتگوها</span>
                </div>
                <Button onClick={createNewChat} title="چت جدید" variant="ghost" size="icon" icon={Plus} className="p-1.5 text-text-muted hover:bg-bg-brand-soft hover:text-brand" />
              </div>

              <div className="space-y-3">
                {loadingChats ? (
                  <SkeletonList rows={3} />
                ) : chats.length === 0 ? (
                  <p className="text-center text-xs text-text-muted">
                    هنوز چتی ثبت نشده
                  </p>
                ) : (
                  chats.map((chat) => (
                    <div
                      key={chat.id}
                      onClick={() => fetchMessages(chat.id)}
                      className={[
                        "group relative w-full cursor-pointer overflow-hidden rounded-2xl border p-4 text-right transition-all hover:shadow-lg",
                        activeChatId === chat.id
                          ? "border-brand bg-bg-brand-soft shadow-brand"
                          : "border-border-base bg-bg-panel-alt hover:border-brand hover:bg-bg-brand-soft",
                      ].join(" ")}
                    >
                      <div className="relative">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-sm font-bold text-text-primary transition-colors group-hover:text-brand">
                            {chat.title}
                          </span>
                          <Button onClick={(e) => { e.stopPropagation(); deleteChat(chat.id); }} title="حذف چت" variant="ghost" size="icon" icon={Trash2} className="p-1 text-text-subtle opacity-0 transition-all hover:bg-danger/10 hover:text-danger group-hover:opacity-100" />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-text-subtle">
                          <span>
                            {chat.totalTokens.toLocaleString("fa-IR")} توکن
                          </span>
                          <span>
                            {Math.round(chat.totalCost * usdRate).toLocaleString("fa-IR")} تومان
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="border-t border-border-base p-6">
              <div className="relative overflow-hidden rounded-2xl border border-gold bg-bg-gold-soft p-4">
                <div className="relative">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-2xl">💡</span>
                    <span className="text-xs font-bold text-gold">
                      نکته مهم
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-text-secondary">
                    برای بهترین نتیجه، درخواست خود را واضح و دقیق بیان کنید.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Chat */}
        <main className="flex flex-1 flex-col overflow-hidden">
          <header className="m-2 rounded-xl border border-border-panel bg-bg-panel-hard shadow-sm backdrop-blur-2xl">
            <div className="flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-4">
                <Button onClick={() => setSidebarOpen(true)} variant="primary" hideIcon className="group p-2.5 lg:hidden">
                  <Menu className="h-5 w-5 text-text-subtle transition-colors group-hover:text-brand" />
                </Button>
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-bg-brand-soft p-2">
                    <MessageCircle className="h-5 w-5 text-brand" />
                  </div>
                  <div>
                    <h1 className="text-sm font-bold text-text-primary">
                      گفتگو با دستیار
                    </h1>
                    <p className="text-xs text-text-muted">
                      پاسخ‌های هوشمند و سریع
                    </p>
                  </div>
                </div>
              </div>

              {segment && (
                <div className="hidden items-center gap-2.5 sm:flex">
                  <div className="flex items-center gap-2 rounded-full border border-brand bg-bg-brand-soft px-4 py-2 backdrop-blur-xl">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
                    </span>
                    <span className="text-xs font-bold text-brand">
                      {segment.count.toLocaleString("fa-IR")} نفر
                    </span>
                  </div>
                </div>
              )}
            </div>
          </header>

          <div className="flex flex-1 flex-col overflow-hidden">
            <div
              ref={chatScrollRef}
              className="flex-1 overflow-y-auto px-6 py-8 sm:px-8 lg:px-12"
            >
              <div className="mx-auto max-w-4xl space-y-6">
                {messages.length === 0 && (
                  <div className="flex justify-center py-20">
                    <p className="text-center text-text-muted">
                      یک چت انتخاب کنید یا پیام جدید بنویسید
                    </p>
                  </div>
                )}
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={
                      m.role === "user"
                        ? "flex justify-start"
                        : "flex justify-end"
                    }
                  >
                    <div
                      className={[
                        "group relative max-w-[85%] overflow-hidden rounded-3xl border shadow-xl transition-all hover:shadow-2xl sm:max-w-[75%]",
                        m.role === "user"
                          ? "border-border-base bg-bg-panel-alt text-text-primary"
                          : "border-[#24543e]/30 text-white shadow-[#24543e]/20",
                      ].join(" ")}
                      style={
                        m.role === "assistant"
                          ? { backgroundColor: "#24543e" }
                          : undefined
                      }
                    >
                      <div className="relative px-5 py-4">
                        {m.role === "assistant" ? (
                          <div className="prose prose-sm prose-invert max-w-none text-sm leading-relaxed">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={markdownComponents}
                            >
                              {m.content}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <div className="whitespace-pre-wrap text-sm leading-relaxed">
                            {m.content}
                          </div>
                        )}
                        {m.cost != null && (
                          <div className="mt-2 border-t border-white/10 pt-2 text-[10px] text-white/50">
                            {Math.round(m.cost * usdRate).toLocaleString("fa-IR")} تومان
                            {" | "}
                            {m.promptTokens}+{m.completionTokens} توکن
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {busy && (
                  <div className="flex justify-end">
                    <div
                      className="max-w-[85%] overflow-hidden rounded-3xl border border-[#24543e]/30 shadow-xl shadow-[#24543e]/20 sm:max-w-[75%]"
                      style={{ backgroundColor: "#24543e" }}
                    >
                      <div className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex gap-1.5">
                            <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-white [animation-delay:-0.3s]" />
                            <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-white [animation-delay:-0.15s]" />
                            <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-white" />
                          </div>
                          <span className="text-sm text-white/90">
                            در حال پردازش...
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="m-2 rounded-xl border border-border-panel bg-bg-panel-hard shadow-lg backdrop-blur-2xl">
              <div className="mx-auto max-w-4xl px-3 py-3 sm:px-5">
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <textarea
                      ref={inputRef}
                      rows={1}
                      dir="rtl"
                      value={input}
                      onChange={(e) => {
                        setInput(e.target.value);
                        e.target.style.height = "auto";
                        e.target.style.height = e.target.scrollHeight + "px";
                      }}
                      onKeyDown={onKeyDown}
                      disabled={!aiStatus?.enabled || aiStatus.balance <= 0}
                      maxLength={aiStatus?.maxMessageCharacters || 4000}
                      placeholder={
                        aiStatus?.enabled && aiStatus.balance <= 0
                          ? "اعتبار هوش مصنوعی شما به پایان رسیده است؛ برای ادامه، اعتبار خود را شارژ کنید."
                          : aiStatus?.enabled
                          ? `پیام خود را بنویسید... (اعتبار: ${(aiStatus?.balance || 0).toLocaleString("fa-IR")} تومان)`
                          : "سرویس هوش مصنوعی در دسترس نیست"
                      }
                      className="block max-h-40 min-h-12 w-full resize-none overflow-y-auto rounded-2xl border border-border-base bg-bg-panel-alt px-5 py-3.5 text-sm leading-5 text-text-primary outline-none transition-all placeholder:text-text-subtle focus:border-brand focus:ring-4 focus:ring-brand/10"
                    />
                  </div>
                  <Button onClick={send} disabled={ busy || !input.trim() || !aiStatus?.enabled || aiStatus.balance <= 0 } aria-label="ارسال پیام" title="ارسال پیام" variant="primary" size="icon" icon={Send} className="h-11 w-11 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-overlay-bg backdrop-blur-sm lg:hidden"
        />
      )}
    </div>
  );
}
