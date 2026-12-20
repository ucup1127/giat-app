"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type {
  ActivityStatusKey,
  ParticipantStatusKey,
  PaymentStatusKey,
  TaskStateKey,
} from "@/lib/i18n/types";

export function ActivityStatusBadge({
  status,
  label,
  spotsLeft,
  frosted = false,
}: {
  status: ActivityStatusKey;
  label: string;
  spotsLeft?: number;
  frosted?: boolean;
}) {
  let display = label;
  if (
    status === "OPEN" &&
    typeof spotsLeft === "number" &&
    spotsLeft > 0 &&
    spotsLeft <= 4
  ) {
    display = `Sisa ${spotsLeft} slot`;
  }

  if (frosted) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 dark:bg-zinc-950/75 px-2.5 py-1 text-[11px] font-semibold text-slate-900 dark:text-slate-100 backdrop-blur-md shadow-sm ring-1 ring-black/5 dark:ring-white/10">
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            status === "OPEN"
              ? typeof spotsLeft === "number" && spotsLeft <= 4
                ? "bg-orange-500"
                : "bg-emerald-500"
              : status === "FULL"
              ? "bg-amber-500"
              : "bg-slate-400"
          )}
        />
        {display}
      </span>
    );
  }

  const styles: Record<ActivityStatusKey, string> = {
    OPEN: "bg-ok-soft text-ok border-ok/20",
    FULL: "bg-warn-soft text-warn border-warn/20",
    CLOSED: "bg-surface-muted text-ink-muted border-border",
    COMPLETED: "bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        styles[status]
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "OPEN"
            ? "bg-ok"
            : status === "FULL"
            ? "bg-warn"
            : "bg-current"
        )}
      />
      {display}
    </span>
  );
}

export function PaymentStatusBadge({
  status,
  label,
}: {
  status: PaymentStatusKey;
  label: string;
}) {
  const styles: Record<PaymentStatusKey, string> = {
    UNPAID: "bg-danger-soft text-danger border-danger/20",
    DP: "bg-warn-soft text-warn border-warn/20",
    PAID: "bg-ok-soft text-ok border-ok/20",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        styles[status]
      )}
    >
      {label}
    </span>
  );
}

export function ParticipantStatusBadge({
  status,
  label,
}: {
  status: ParticipantStatusKey;
  label: string;
}) {
  const styles: Record<ParticipantStatusKey, string> = {
    CONFIRMED: "bg-ok-soft text-ok border-ok/20",
    WAITLIST: "bg-warn-soft text-warn border-warn/20",
    CANCELLED: "bg-surface-muted text-ink-muted border-border line-through",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        styles[status]
      )}
    >
      {label}
    </span>
  );
}

export function TaskStateBadge({
  state,
  label,
}: {
  state: TaskStateKey;
  label: string;
}) {
  const styles: Record<TaskStateKey, string> = {
    AVAILABLE: "bg-surface-muted text-ink-muted border-border",
    CLAIMED: "bg-warn-soft text-warn border-warn/20",
    READY: "bg-ok-soft text-ok border-ok/20",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        styles[state]
      )}
    >
      {label}
    </span>
  );
}
