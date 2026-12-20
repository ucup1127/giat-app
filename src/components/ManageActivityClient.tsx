"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpCircle,
  Copy,
  Download,
  Lock,
  Plus,
  Share2,
  Trash2,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { confirmAction, toastSuccess } from "@/lib/alerts";
import {
  cn,
  computeFinanceSummary,
  escapeCsvCell,
  formatCurrency,
  formatDateTime,
  getTaskState,
} from "@/lib/utils";
import {
  ActivityStatusBadge,
  ParticipantStatusBadge,
  TaskStateBadge,
} from "./StatusBadge";
import type { ActivityDetailDTO, SerializedParticipant } from "@/lib/types";
import type { ActivityStatusKey, PaymentStatusKey } from "@/lib/i18n/types";

type ManageTab = "participants" | "expenses" | "tasks";

export function ManageActivityClient({
  initialActivity,
  authorized,
}: {
  initialActivity: ActivityDetailDTO;
  authorized: boolean;
}) {
  const router = useRouter();
  const { locale, dict } = useLocale();
  const [activity, setActivity] = useState<ActivityDetailDTO>(initialActivity);
  const [tab, setTab] = useState<ManageTab>("participants");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [edits, setEdits] = useState<
    Record<string, { paymentStatus: PaymentStatusKey; amountPaid: string }>
  >({});

  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expPaidBy, setExpPaidBy] = useState(initialActivity.hostName);
  const [expReceipt, setExpReceipt] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [origin, setOrigin] = useState(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  );

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const confirmed = useMemo(
    () => activity.participants.filter((p) => p.status === "CONFIRMED"),
    [activity.participants]
  );
  const waitlist = useMemo(
    () => activity.participants.filter((p) => p.status === "WAITLIST"),
    [activity.participants]
  );
  const cancelled = useMemo(
    () => activity.participants.filter((p) => p.status === "CANCELLED"),
    [activity.participants]
  );

  const finance = useMemo(
    () =>
      computeFinanceSummary({
        feePerPerson: activity.feePerPerson,
        confirmedParticipants: confirmed,
        expenses: activity.expenses,
      }),
    [activity.feePerPerson, confirmed, activity.expenses]
  );

  const waReport = useMemo(() => {
    const baseUrl = origin;
    const lines: string[] = [
      `*${dict.manage.waReportHeader}: ${activity.title}*`,
      `${dict.manage.waReportDate}: ${formatDateTime(activity.eventDate, locale)}`,
      `${dict.manage.waReportLocation}: ${activity.location}`,
      `${dict.manage.waReportQuota}: ${confirmed.length}/${activity.maxQuota} (${dict.activityStatus[activity.status]})`,
      `${dict.manage.waReportFee}: ${
        activity.feePerPerson === 0
          ? dict.common.free
          : formatCurrency(activity.feePerPerson, locale)
      }`,
      "",
      `*${dict.manage.waReportCollected}:* ${formatCurrency(finance.totalCollected, locale)}`,
      `*${dict.manage.waReportSpent}:* ${formatCurrency(finance.totalExpenses, locale)}`,
      `*${dict.manage.waReportBalance}:* ${formatCurrency(finance.balance, locale)}`,
      "",
      `*${dict.manage.waReportParticipants} (${confirmed.length}):*`,
      ...confirmed.map(
        (p, i) =>
          `${i + 1}. ${p.name} — ${dict.paymentStatus[p.paymentStatus]} (${formatCurrency(
            p.amountPaid,
            locale
          )})`
      ),
    ];

    if (waitlist.length > 0) {
      lines.push("");
      lines.push(`*${dict.manage.waReportWaitlist} (${waitlist.length}):*`);
      waitlist.forEach((p, i) => lines.push(`W${i + 1}. ${p.name}`));
    }

    if (activity.expenses.length > 0) {
      lines.push("");
      lines.push(`*${dict.manage.waReportExpenses}:*`);
      activity.expenses.forEach((e) =>
        lines.push(`- ${e.title}: ${formatCurrency(e.amount, locale)} (${e.paidBy})`)
      );
    }

    if (activity.taskItems.length > 0) {
      lines.push("");
      lines.push(`*${dict.manage.waReportTasks}:*`);
      activity.taskItems.forEach((t) => {
        const st = getTaskState(t);
        lines.push(
          `- [${dict.taskState[st]}] ${t.title}${
            t.assigneeName ? ` (${t.assigneeName})` : ""
          }`
        );
      });
    }

    lines.push("");
    lines.push(`${dict.manage.waReportJoin}: ${baseUrl}/g/${activity.slug}`);
    return lines.join("\n");
  }, [activity, confirmed, waitlist, finance, locale, dict, origin]);

  if (!authorized) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-bold text-ink">
          {dict.manage.accessDeniedTitle}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {dict.manage.accessDeniedDesc}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href={`/g/${activity.slug}`}
            className="inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-surface-muted"
          >
            {dict.manage.backToDetail}
          </Link>
          <Link
            href={`/profile?next=/g/${activity.slug}/manage`}
            className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            {dict.nav.signIn}
          </Link>
        </div>
      </div>
    );
  }

  const getParticipantEdit = (p: SerializedParticipant) =>
    edits[p.id] ?? {
      paymentStatus: p.paymentStatus,
      amountPaid: String(p.amountPaid),
    };

  const setParticipantEdit = (
    p: SerializedParticipant,
    patch: Partial<{ paymentStatus: PaymentStatusKey; amountPaid: string }>
  ) => {
    const current = getParticipantEdit(p);
    setEdits((prev) => ({
      ...prev,
      [p.id]: { ...current, ...patch },
    }));
  };

  const handleStatusChange = async (nextStatus: ActivityStatusKey) => {
    setBusyId("status");
    try {
      const res = await fetch(`/api/activities/${activity.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        toastSuccess(dict.manage.activityUpdated);
      }
    } finally {
      setBusyId(null);
    }
  };

  const updateParticipant = async (
    participantId: string,
    payload: {
      status?: "CONFIRMED" | "WAITLIST" | "CANCELLED";
      paymentStatus?: PaymentStatusKey;
      amountPaid?: number;
    }
  ) => {
    setBusyId(participantId);
    try {
      const res = await fetch(
        `/api/activities/${activity.slug}/participants/${participantId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        toastSuccess(dict.manage.savedToast);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelParticipant = async (p: SerializedParticipant) => {
    const ok = await confirmAction({
      title: `${dict.manage.cancelParticipant} ${p.name}?`,
      text: dict.manage.subtitle,
      confirmText: dict.manage.cancelParticipant,
      cancelText: dict.common.cancel,
      danger: true,
    });
    if (!ok) return;
    await updateParticipant(p.id, { status: "CANCELLED" });
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(expAmount);
    if (expTitle.trim().length < 2 || Number.isNaN(amountNum) || amountNum < 1) return;
    setBusyId("new-expense");
    try {
      const res = await fetch(`/api/activities/${activity.slug}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: expTitle.trim(),
          amount: Math.round(amountNum),
          paidBy: expPaidBy.trim() || activity.hostName,
          receiptUrl: expReceipt.trim() || null,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        setExpTitle("");
        setExpAmount("");
        setExpReceipt("");
        toastSuccess(dict.manage.savedToast);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    const ok = await confirmAction({
      title: dict.manage.deleteExpenseConfirm,
      confirmText: dict.common.delete,
      cancelText: dict.common.cancel,
      danger: true,
    });
    if (!ok) return;
    setBusyId(expenseId);
    try {
      const res = await fetch(
        `/api/activities/${activity.slug}/expenses/${expenseId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        toastSuccess(dict.manage.savedToast);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (taskTitle.trim().length < 2) return;
    setBusyId("new-task");
    try {
      const res = await fetch(`/api/activities/${activity.slug}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: taskTitle.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        setTaskTitle("");
        toastSuccess(dict.manage.savedToast);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    const ok = await confirmAction({
      title: dict.manage.deleteTaskBtn,
      confirmText: dict.common.delete,
      cancelText: dict.common.cancel,
      danger: true,
    });
    if (!ok) return;
    setBusyId(taskId);
    try {
      const res = await fetch(
        `/api/activities/${activity.slug}/tasks/${taskId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        toastSuccess(dict.manage.savedToast);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyWa = async () => {
    await navigator.clipboard.writeText(waReport);
    toastSuccess(dict.manage.waCopied);
  };

  const handleBroadcastWa = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(waReport)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleDownloadCsv = () => {
    const rows: Array<Array<string | number>> = [
      ["SECTION", "NAME / ITEM", "CONTACT / PAID BY", "STATUS", "AMOUNT (IDR)", "TIMESTAMP"],
      ...activity.participants.map((p) => [
        "PARTICIPANT",
        p.name,
        p.contact,
        `${p.status} / ${p.paymentStatus}`,
        p.amountPaid,
        p.joinedAt,
      ]),
      ...activity.expenses.map((e) => [
        "EXPENSE",
        e.title,
        e.paidBy,
        "RECORDED",
        e.amount,
        e.createdAt,
      ]),
      ...activity.taskItems.map((t) => [
        "TASK",
        t.title,
        t.assigneeName || "-",
        getTaskState(t),
        0,
        t.createdAt,
      ]),
    ];

    const csv = rows.map((r) => r.map(escapeCsvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `giat-${activity.slug}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDeleteActivity = async () => {
    const ok = await confirmAction({
      title: dict.manage.deleteActivityTitle,
      text: dict.manage.deleteActivityDesc,
      confirmText: dict.manage.deleteActivityBtn,
      cancelText: dict.common.cancel,
      danger: true,
    });
    if (!ok) return;
    setBusyId("delete-activity");
    try {
      const res = await fetch(`/api/activities/${activity.slug}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toastSuccess("Kegiatan telah dihapus");
        router.push("/explore");
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/g/${activity.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{dict.manage.backToDetail}</span>
        </Link>
        <ActivityStatusBadge
          status={activity.status}
          label={dict.activityStatus[activity.status]}
        />
      </div>

      {/* Header */}
      <header className="mb-6 rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="text-xs font-semibold text-accent">
              {dict.manage.title}
            </span>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {activity.title}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {dict.manage.subtitle}
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-medium text-ink-muted">
              {dict.manage.statusControl}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(["OPEN", "FULL", "CLOSED", "COMPLETED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={busyId === "status"}
                  onClick={() => handleStatusChange(st)}
                  className={cn(
                    "h-8 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer",
                    activity.status === st
                      ? "border-slate-900 bg-slate-900 text-white dark:border-accent dark:bg-accent"
                      : "border-border bg-bg text-ink-muted hover:text-ink"
                  )}
                >
                  {dict.activityStatus[st]}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5 sm:grid-cols-4">
          <div>
            <span className="block text-xs text-ink-muted">{dict.common.slots}</span>
            <span className="font-mono text-xl font-bold tabular-nums text-ink">
              {confirmed.length}/{activity.maxQuota}
            </span>
          </div>
          <div>
            <span className="block text-xs text-ink-muted">
              {dict.detail.totalCollected}
            </span>
            <span className="font-mono text-xl font-bold tabular-nums text-ok">
              {formatCurrency(finance.totalCollected, locale)}
            </span>
          </div>
          <div>
            <span className="block text-xs text-ink-muted">
              {dict.detail.totalExpenses}
            </span>
            <span className="font-mono text-xl font-bold tabular-nums text-ink">
              {formatCurrency(finance.totalExpenses, locale)}
            </span>
          </div>
          <div>
            <span className="block text-xs text-ink-muted">
              {dict.detail.currentBalance}
            </span>
            <span
              className={cn(
                "font-mono text-xl font-bold tabular-nums",
                finance.balance >= 0 ? "text-ok" : "text-danger"
              )}
            >
              {formatCurrency(finance.balance, locale)}
            </span>
          </div>
        </div>
      </header>

      {/* Export Bar */}
      <section className="mb-8 rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-ink">
            {dict.manage.exportSection}
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleBroadcastWa}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover transition-colors cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              {dict.manage.copyWaText}
            </button>
            <button
              type="button"
              onClick={handleCopyWa}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-bg px-3.5 text-xs font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {dict.common.copy}
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-bg px-3.5 text-xs font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {dict.manage.downloadCsv}
            </button>
          </div>
        </div>

        <details className="mt-4">
          <summary className="cursor-pointer text-xs font-medium text-ink-muted hover:text-ink">
            {dict.manage.invitePreviewTitle}
          </summary>
          <pre className="mt-2 max-h-60 overflow-auto rounded-xl border border-border bg-bg p-3.5 font-mono text-[11px] leading-relaxed text-ink whitespace-pre-wrap">
            {waReport}
          </pre>
        </details>
      </section>

      {/* Tabs */}
      <div className="no-scrollbar mb-6 flex items-center gap-1 border-b border-border overflow-x-auto">
        {(
          [
            {
              key: "participants" as ManageTab,
              label: `${dict.manage.participantsTab} (${activity.participants.length})`,
            },
            {
              key: "expenses" as ManageTab,
              label: `${dict.manage.expensesTab} (${activity.expenses.length})`,
            },
            {
              key: "tasks" as ManageTab,
              label: `${dict.manage.tasksTab} (${activity.taskItems.length})`,
            },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "relative shrink-0 px-4 py-3 text-sm font-medium transition-colors cursor-pointer",
              tab === item.key ? "text-ink" : "text-ink-muted hover:text-ink"
            )}
          >
            {item.label}
            {tab === item.key && (
              <motion.span
                layoutId="manage-tab-underline"
                transition={{ type: "spring", stiffness: 450, damping: 34 }}
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
              />
            )}
          </button>
        ))}
      </div>

      {/* PARTICIPANTS */}
      {tab === "participants" && (
        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <div className="border-b border-border px-5 py-3.5">
              <h3 className="text-sm font-semibold text-ink">
                {dict.participantStatus.CONFIRMED} ({confirmed.length})
              </h3>
            </div>
            <ul className="divide-y divide-border/70">
              {confirmed.map((p) => {
                const edit = getParticipantEdit(p);
                return (
                  <li
                    key={p.id}
                    className="flex flex-col gap-3 p-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink">{p.name}</p>
                      <p className="font-mono text-xs text-ink-muted">{p.contact}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={edit.paymentStatus}
                        onChange={(e) => {
                          const nextPay = e.target.value as PaymentStatusKey;
                          setParticipantEdit(p, {
                            paymentStatus: nextPay,
                            amountPaid:
                              nextPay === "PAID" && Number(edit.amountPaid) === 0
                                ? String(activity.feePerPerson)
                                : nextPay === "UNPAID"
                                ? "0"
                                : edit.amountPaid,
                          });
                        }}
                        className="h-9 rounded-lg border border-border bg-bg px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
                      >
                        <option value="UNPAID">{dict.paymentStatus.UNPAID}</option>
                        <option value="DP">{dict.paymentStatus.DP}</option>
                        <option value="PAID">{dict.paymentStatus.PAID}</option>
                      </select>

                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={edit.amountPaid}
                        onChange={(e) =>
                          setParticipantEdit(p, { amountPaid: e.target.value })
                        }
                        aria-label={dict.manage.amountPaidInput}
                        className="h-9 w-28 rounded-lg border border-border bg-bg px-2.5 font-mono text-xs tabular-nums text-ink focus:border-accent focus:outline-none"
                      />

                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() =>
                          updateParticipant(p.id, {
                            paymentStatus: edit.paymentStatus,
                            amountPaid: Math.max(
                              0,
                              Math.round(Number(edit.amountPaid) || 0)
                            ),
                          })
                        }
                        className="h-9 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:opacity-90 dark:bg-white dark:text-slate-900 disabled:opacity-50 cursor-pointer"
                      >
                        {dict.manage.updatePayment}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() =>
                          updateParticipant(p.id, {
                            paymentStatus: "PAID",
                            amountPaid: activity.feePerPerson,
                          })
                        }
                        className="h-9 rounded-lg bg-ok-soft px-3 text-xs font-semibold text-ok hover:opacity-85 disabled:opacity-50 cursor-pointer"
                      >
                        {dict.paymentStatus.PAID}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleCancelParticipant(p)}
                        className="h-9 rounded-lg border border-border px-2.5 text-xs text-ink-muted hover:border-danger/40 hover:text-danger cursor-pointer"
                      >
                        {dict.manage.cancelParticipant}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <div className="border-b border-border bg-warn-soft/50 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-warn">
                {dict.participantStatus.WAITLIST} ({waitlist.length})
              </h3>
            </div>
            {waitlist.length === 0 ? (
              <p className="p-6 text-xs text-ink-muted">{dict.manage.noWaitlist}</p>
            ) : (
              <ul className="divide-y divide-border/70">
                {waitlist.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-ink">{p.name}</p>
                      <p className="font-mono text-xs text-ink-muted">{p.contact}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() =>
                          updateParticipant(p.id, { status: "CONFIRMED" })
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-ok px-3 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                      >
                        <ArrowUpCircle className="h-3.5 w-3.5" />
                        {dict.manage.promoteWaitlist}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleCancelParticipant(p)}
                        className="h-8 rounded-lg border border-border px-2.5 text-xs text-ink-muted hover:text-danger cursor-pointer"
                      >
                        {dict.manage.cancelParticipant}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {cancelled.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
              <div className="border-b border-border px-5 py-3.5">
                <h3 className="text-sm font-semibold text-ink-muted">
                  {dict.participantStatus.CANCELLED} ({cancelled.length})
                </h3>
              </div>
              <ul className="divide-y divide-border/70">
                {cancelled.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 p-4 sm:px-5"
                  >
                    <div className="flex items-center gap-3">
                      <ParticipantStatusBadge
                        status="CANCELLED"
                        label={dict.participantStatus.CANCELLED}
                      />
                      <span className="text-sm text-ink-muted">{p.name}</span>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() =>
                        updateParticipant(p.id, { status: "WAITLIST" })
                      }
                      className="h-8 rounded-lg border border-border px-3 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                    >
                      {dict.manage.restoreParticipant}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* EXPENSES */}
      {tab === "expenses" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddExpense}
            className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4"
          >
            <h3 className="text-sm font-semibold text-ink">
              {dict.manage.addExpenseTitle}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder={dict.manage.expenseTitlePlaceholder}
                className="h-10 rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
              <input
                type="number"
                required
                min={1}
                step={1000}
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder={dict.manage.expenseAmountPlaceholder}
                className="h-10 rounded-xl border border-border bg-bg px-3.5 font-mono text-sm tabular-nums text-ink focus:border-accent focus:outline-none"
              />
              <input
                type="text"
                required
                value={expPaidBy}
                onChange={(e) => setExpPaidBy(e.target.value)}
                placeholder={dict.manage.expensePaidByPlaceholder}
                className="h-10 rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
              <input
                type="url"
                value={expReceipt}
                onChange={(e) => setExpReceipt(e.target.value)}
                placeholder={dict.manage.expenseReceiptPlaceholder}
                className="h-10 rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busyId === "new-expense"}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-5 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {dict.manage.addExpenseBtn}
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            {activity.expenses.length === 0 ? (
              <p className="p-8 text-center text-sm text-ink-muted">
                {dict.detail.noExpenses}
              </p>
            ) : (
              <ul className="divide-y divide-border/70">
                {activity.expenses.map((exp) => (
                  <li
                    key={exp.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">{exp.title}</p>
                      <p className="text-xs text-ink-muted">
                        {dict.detail.paidByLabel}: {exp.paidBy}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                        {formatCurrency(exp.amount, locale)}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === exp.id}
                        onClick={() => handleDeleteExpense(exp.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TASKS */}
      {tab === "tasks" && (
        <div className="space-y-5">
          <form onSubmit={handleAddTask} className="flex gap-2">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder={dict.manage.addTaskPlaceholder}
              className="h-10 flex-1 rounded-xl border border-border bg-surface px-3.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={busyId === "new-task" || taskTitle.trim().length < 2}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:opacity-90 dark:bg-white dark:text-slate-900 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              {dict.manage.addTaskBtn}
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            {activity.taskItems.length === 0 ? (
              <p className="p-8 text-center text-sm text-ink-muted">
                {dict.detail.noTasks}
              </p>
            ) : (
              <ul className="divide-y divide-border/70">
                {activity.taskItems.map((task) => {
                  const st = getTaskState(task);
                  return (
                    <li
                      key={task.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5"
                    >
                      <div className="flex items-center gap-3">
                        <TaskStateBadge state={st} label={dict.taskState[st]} />
                        <div>
                          <p className="text-sm font-medium text-ink">{task.title}</p>
                          {task.assigneeName && (
                            <p className="text-xs text-ink-muted">
                              {task.assigneeName}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === task.id}
                        onClick={() => handleDeleteTask(task.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs text-ink-muted hover:border-danger/40 hover:text-danger cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {dict.manage.deleteTaskBtn}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Danger Zone */}
      <section className="mt-12 flex flex-col gap-4 rounded-2xl border border-danger/25 bg-danger-soft/50 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-danger">
            {dict.manage.deleteActivityTitle}
          </h3>
          <p className="mt-1 text-xs text-ink-muted">
            {dict.manage.deleteActivityDesc}
          </p>
        </div>
        <button
          type="button"
          disabled={busyId === "delete-activity"}
          onClick={handleDeleteActivity}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-danger px-4 text-xs font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
          {dict.manage.deleteActivityBtn}
        </button>
      </section>
    </motion.div>
  );
}
