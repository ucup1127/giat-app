"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Send, Trash2 } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { useAuth } from "./AuthProvider";
import { alertError, confirmAction, toastSuccess } from "@/lib/alerts";
import { cn } from "@/lib/utils";
import type { SerializedMessage } from "@/lib/types";

const NAME_STORAGE_KEY = "giat_chat_name";
const POLL_INTERVAL_MS = 4000;

function formatTime(iso: string, locale: "id" | "en"): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ActivityChat({
  slug,
  isHost,
}: {
  slug: string;
  isHost: boolean;
}) {
  const { locale, dict } = useLocale();
  const { user } = useAuth();

  const [messages, setMessages] = useState<SerializedMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [content, setContent] = useState("");
  const [guestName, setGuestName] = useState("");

  const lastTimestampRef = useRef<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const initialLoadedRef = useRef(false);

  useEffect(() => {
    if (user?.name) {
      setGuestName(user.name);
      return;
    }
    try {
      const saved = window.localStorage.getItem(NAME_STORAGE_KEY);
      if (saved) setGuestName(saved);
    } catch {
      // ignore
    }
  }, [user?.name]);

  const fetchMessages = useCallback(
    async (incremental: boolean) => {
      try {
        const after =
          incremental && lastTimestampRef.current
            ? `?after=${encodeURIComponent(lastTimestampRef.current)}`
            : "";
        const res = await fetch(`/api/activities/${slug}/messages${after}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        const incoming: SerializedMessage[] = data.messages ?? [];
        if (incoming.length > 0) {
          lastTimestampRef.current = incoming[incoming.length - 1].createdAt;
          setMessages((prev) => {
            if (!incremental) return incoming;
            const seen = new Set(prev.map((m) => m.id));
            const unique = incoming.filter((m) => !seen.has(m.id));
            return unique.length > 0 ? [...prev, ...unique] : prev;
          });
        } else if (!incremental) {
          setMessages([]);
        }
      } finally {
        if (!initialLoadedRef.current) {
          initialLoadedRef.current = true;
          setLoading(false);
        }
      }
    },
    [slug]
  );

  // Initial load + visibility-aware lightweight incremental polling
  useEffect(() => {
    fetchMessages(false);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchMessages(true);
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchMessages(true);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchMessages]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const sender = (user?.name ?? guestName).trim();
    const text = content.trim();

    if (sender.length < 2) {
      alertError(dict.detail.chatNameLabel, dict.validation.nameMin);
      return;
    }
    if (!text) return;

    if (!user) {
      try {
        window.localStorage.setItem(NAME_STORAGE_KEY, sender);
      } catch {
        // ignore
      }
    }

    setSending(true);
    try {
      const res = await fetch(`/api/activities/${slug}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderName: sender, content: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        alertError(dict.common.errorGeneric);
        return;
      }

      const saved: SerializedMessage = data.message;
      lastTimestampRef.current = saved.createdAt;
      setMessages((prev) =>
        prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]
      );
      setContent("");
    } catch {
      alertError(dict.common.errorGeneric);
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (msgId: string) => {
    const ok = await confirmAction({
      title: dict.detail.chatDeleteConfirm,
      confirmText: dict.common.delete,
      cancelText: dict.common.cancel,
      danger: true,
    });
    if (!ok) return;

    const res = await fetch(`/api/activities/${slug}/messages/${msgId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== msgId));
      toastSuccess(dict.detail.chatDeleted);
    }
  };

  const currentSenderLower = (user?.name ?? guestName).trim().toLowerCase();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-ink">{dict.detail.chatTitle}</h3>
          <p className="text-sm text-ink-muted">{dict.detail.chatSubtitle}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-ok animate-pulse" />
          {dict.detail.chatLiveBadge}
        </span>
      </div>

      {/* Chat Container */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        {/* Message Feed */}
        <div className="h-[380px] overflow-y-auto p-4 sm:p-5 space-y-4">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-ink-muted">
              {dict.common.loading}
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full items-center justify-center px-4 text-center text-sm text-ink-muted">
              {dict.detail.chatEmpty}
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = user
                ? msg.userId === user.id
                : currentSenderLower.length >= 2 &&
                  msg.senderName.trim().toLowerCase() === currentSenderLower;

              return (
                <div
                  key={msg.id}
                  className={cn(
                    "group flex items-end gap-2.5",
                    isMine ? "justify-end" : "justify-start"
                  )}
                >
                  {!isMine && (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-muted font-mono text-[10px] font-semibold text-ink-muted">
                      {getInitials(msg.senderName)}
                    </span>
                  )}

                  <div
                    className={cn(
                      "max-w-[78%] space-y-1",
                      isMine ? "items-end flex flex-col" : "items-start flex flex-col"
                    )}
                  >
                    <div className="flex items-center gap-1.5 px-1 text-[11px] text-ink-muted">
                      <span className="font-medium text-ink/80">
                        {msg.senderName}
                      </span>
                      {msg.isHost && (
                        <span className="rounded-full bg-accent-soft px-1.5 py-0 text-[10px] font-semibold text-accent">
                          Host
                        </span>
                      )}
                      <span className="font-mono text-[10px] tabular-nums">
                        {formatTime(msg.createdAt, locale)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isHost && isMine && (
                        <button
                          type="button"
                          onClick={() => handleDelete(msg.id)}
                          aria-label={dict.common.delete}
                          className="opacity-0 group-hover:opacity-100 inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:text-danger transition-all cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}

                      <p
                        className={cn(
                          "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words",
                          isMine
                            ? "bg-accent text-white rounded-br-sm"
                            : "bg-surface-muted text-ink rounded-bl-sm"
                        )}
                      >
                        {msg.content}
                      </p>

                      {isHost && !isMine && (
                        <button
                          type="button"
                          onClick={() => handleDelete(msg.id)}
                          aria-label={dict.common.delete}
                          className="opacity-0 group-hover:opacity-100 inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:text-danger transition-all cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={scrollEndRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="border-t border-border bg-bg/60 p-3 sm:p-4 space-y-2.5"
        >
          {!user && (
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder={dict.detail.chatNamePlaceholder}
              aria-label={dict.detail.chatNameLabel}
              className="h-9 w-full sm:w-56 rounded-xl border border-border bg-surface px-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
          )}

          <div className="flex items-end gap-2">
            <textarea
              rows={1}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={dict.detail.chatPlaceholder}
              className="max-h-28 min-h-[40px] flex-1 resize-none rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
            <button
              type="submit"
              disabled={sending || content.trim().length === 0}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-semibold text-white shadow-sm hover:bg-accent-hover disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{dict.detail.chatSend}</span>
            </button>
          </div>

          <p className="text-[11px] text-ink-muted">{dict.detail.chatHint}</p>
        </form>
      </div>
    </div>
  );
}
