"use client";

import React from "react";
import { motion } from "framer-motion";
import { useLocale } from "@/lib/i18n/context";
import { useAuth } from "./AuthProvider";
import { toastInfo } from "@/lib/alerts";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/types";

export function LanguageSwitcher({
  compact = false,
  idPrefix = "nav",
}: {
  compact?: boolean;
  idPrefix?: string;
}) {
  const { locale, setLocale } = useLocale();
  const { user, setUser } = useAuth();

  const handleSelect = async (next: Locale) => {
    if (next === locale) return;
    setLocale(next);
    toastInfo(
      next === "id"
        ? "Bahasa diubah ke Bahasa Indonesia"
        : "Language switched to English"
    );
    if (user) {
      try {
        const res = await fetch("/api/auth/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale: next }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.user) setUser(data.user);
        }
      } catch {
        // non-blocking
      }
    }
  };

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        "relative inline-flex items-center rounded-xl border border-border bg-surface-muted/70 p-0.5 font-mono text-[11px] font-semibold",
        compact ? "h-8" : "h-9"
      )}
    >
      {(["id", "en"] as const).map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => handleSelect(code)}
            aria-pressed={active}
            className={cn(
              "relative z-10 h-full rounded-[9px] px-2.5 uppercase transition-colors cursor-pointer",
              active ? "text-ink" : "text-ink-muted hover:text-ink"
            )}
          >
            {active && (
              <motion.span
                layoutId={`lang-pill-${idPrefix}`}
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-[9px] bg-surface shadow-sm border border-border/70"
              />
            )}
            {code}
          </button>
        );
      })}
    </div>
  );
}
