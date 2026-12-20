"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  ExternalLink,
  MapPin,
  MessageSquare,
  Plus,
  QrCode,
  Settings,
  Share2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { useAuth } from "./AuthProvider";
import {
  alertError,
  alertSuccess,
  toastSuccess,
} from "@/lib/alerts";
import {
  cn,
  computeFinanceSummary,
  formatCurrency,
  formatDateTime,
  getTaskState,
} from "@/lib/utils";
import {
  ActivityStatusBadge,
  PaymentStatusBadge,
  TaskStateBadge,
} from "./StatusBadge";
import { CoverVisual } from "./CoverVisual";
import type { ActivityDetailDTO } from "@/lib/types";

const ActivityChat = dynamic(
  () => import("./ActivityChat").then((m) => m.ActivityChat),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-border bg-surface text-sm text-ink-muted">
        Loading...
      </div>
    ),
  }
);

type TabKey = "participants" | "tasks" | "finance" | "chat";
const EASE = [0.22, 1, 0.36, 1] as const;

export function ActivityDetailClient({
  initialActivity,
}: {
  initialActivity: ActivityDetailDTO;
}) {
  const { locale, dict } = useLocale();
  const { user } = useAuth();
  const [activity, setActivity] = useState<ActivityDetailDTO>(initialActivity);
  const [activeTab, setActiveTab] = useState<TabKey>("participants");
  const [qrOpen, setQrOpen] = useState(false);

  // RSVP modal state
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
  const [rsvpName, setRsvpName] = useState(user?.name ?? "");
  const [rsvpContact, setRsvpContact] = useState(user?.phone ?? user?.email ?? "");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [rsvpBusy, setRsvpBusy] = useState(false);

  // Task state
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [taskBusyId, setTaskBusyId] = useState<string | null>(null);
  const [claimingTaskId, setClaimingTaskId] = useState<string | null>(null);
  const [claimerName, setClaimerName] = useState(user?.name ?? "");

  const isHost = Boolean(
    user && (user.id === activity.hostId || user.role === "ADMIN")
  );

  const confirmed = useMemo(
    () => activity.participants.filter((p) => p.status === "CONFIRMED"),
    [activity.participants]
  );
  const waitlist = useMemo(
    () => activity.participants.filter((p) => p.status === "WAITLIST"),
    [activity.participants]
  );
  const availableTasks = useMemo(
    () => activity.taskItems.filter((t) => !t.assigneeName && !t.isCompleted),
    [activity.taskItems]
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

  const isFull = confirmed.length >= activity.maxQuota;
  const spotsLeft = Math.max(0, activity.maxQuota - confirmed.length);
  const quotaPct =
    activity.maxQuota > 0
      ? Math.min(100, Math.round((confirmed.length / activity.maxQuota) * 100))
      : 0;
  const isClosed =
    activity.status === "CLOSED" || activity.status === "COMPLETED";

  const maxBar = Math.max(finance.totalTarget, finance.totalCollected, finance.totalExpenses, 1);
  const collectBarPct = Math.min(100, Math.round((finance.totalCollected / maxBar) * 100));
  const spendBarPct = Math.min(100, Math.round((finance.totalExpenses / maxBar) * 100));

  const copyText = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toastSuccess(msg);
    } catch {
      alertError(dict.common.errorGeneric);
    }
  };

  const handleShareLink = () => {
    copyText(
      typeof window !== "undefined" ? window.location.href : "",
      dict.detail.linkCopied
    );
  };

  const handleShareWhatsApp = () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const msg = [
      `*${activity.title}*`,
      `${dict.common.dateLabel}: ${formatDateTime(activity.eventDate, locale)}`,
      `${dict.common.locationLabel}: ${activity.location}`,
      `${dict.common.slots}: ${confirmed.length}/${activity.maxQuota}`,
      `${dict.common.feeLabel}: ${
        activity.feePerPerson === 0
          ? dict.common.free
          : formatCurrency(activity.feePerPerson, locale)
      }`,
      "",
      url,
    ].join("\n");
    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rsvpName.trim().length < 2) {
      alertError(dict.detail.fieldName, dict.validation.nameMin);
      return;
    }
    if (rsvpContact.trim().length < 5) {
      alertError(dict.detail.fieldContact, dict.validation.contactMin);
      return;
    }

    setRsvpBusy(true);
    try {
      const res = await fetch(`/api/activities/${activity.slug}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: rsvpName.trim(),
          contact: rsvpContact.trim(),
          taskId: selectedTaskId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alertError(
          data.error === "ACTIVITY_CLOSED"
            ? dict.detail.rsvpClosed
            : dict.common.errorGeneric
        );
        return;
      }

      setActivity(data.activity);
      setClaimerName((prev) => prev || rsvpName.trim());
      setRsvpName("");
      setRsvpContact("");
      setSelectedTaskId("");
      setRsvpModalOpen(false);

      if (data.participantStatus === "WAITLIST") {
        await alertSuccess(
          dict.detail.rsvpWaitlistTitle,
          dict.detail.rsvpWaitlistSuccess
        );
      } else {
        await alertSuccess(dict.detail.rsvpTitle, dict.detail.rsvpSuccess);
      }
    } catch {
      alertError(dict.common.errorGeneric);
    } finally {
      setRsvpBusy(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskTitle.trim().length < 2) return;
    setTaskBusyId("new");
    try {
      const res = await fetch(`/api/activities/${activity.slug}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTaskTitle.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        setNewTaskTitle("");
        toastSuccess(dict.manage.savedToast);
      }
    } finally {
      setTaskBusyId(null);
    }
  };

  const patchTask = async (
    taskId: string,
    payload: { assigneeName?: string | null; isCompleted?: boolean },
    toastMsg?: string
  ) => {
    setTaskBusyId(taskId);
    try {
      const res = await fetch(
        `/api/activities/${activity.slug}/tasks/${taskId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (res.ok) {
        const data = await res.json();
        setActivity(data.activity);
        if (toastMsg) toastSuccess(toastMsg);
      }
    } finally {
      setTaskBusyId(null);
      setClaimingTaskId(null);
    }
  };

  const payment = activity.paymentInfo;
  const completedTasksCount = activity.taskItems.filter((t) => t.isCompleted).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10"
    >
      {/* Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{dict.common.back}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShareLink}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-medium text-ink shadow-sm hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{dict.detail.copyLink}</span>
          </button>

          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-xs font-medium text-ink shadow-sm hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>{dict.detail.shareWhatsApp}</span>
          </button>

          {isHost && (
            <Link
              href={`/g/${activity.slug}/manage`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white shadow-sm hover:opacity-90 dark:bg-white dark:text-slate-900 transition-opacity"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>{dict.detail.manageBtn}</span>
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-8 space-y-6">
          {/* Sleek Event Hero Card */}
          <header className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <div className="relative aspect-[16/7] w-full overflow-hidden">
              <CoverVisual category={activity.category} />
              <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                <ActivityStatusBadge
                  status={activity.status}
                  label={dict.activityStatus[activity.status]}
                  spotsLeft={spotsLeft}
                  frosted
                />
                <span className="inline-flex items-center rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                  {dict.categories[activity.category]}
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span>
                  {dict.common.host}:{" "}
                  <strong className="font-semibold text-ink">
                    {activity.hostName}
                  </strong>
                </span>
              </div>

              <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
                {activity.title}
              </h1>

              <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base whitespace-pre-line">
                {activity.description}
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <span className="block text-[11px] text-ink-muted">
                      {dict.common.dateLabel}
                    </span>
                    <span className="text-xs font-semibold text-ink">
                      {formatDateTime(activity.eventDate, locale)}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <span className="block text-[11px] text-ink-muted">
                      {dict.common.locationLabel}
                    </span>
                    <span className="text-xs font-semibold text-ink">
                      {activity.location}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <div>
                    <span className="block text-[11px] text-ink-muted">
                      {dict.common.feeLabel}
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                      {activity.feePerPerson === 0
                        ? dict.common.free
                        : `${formatCurrency(activity.feePerPerson, locale)} ${dict.common.perPerson}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* Animated Underline Tabs */}
          <div>
            <div
              role="tablist"
              className="no-scrollbar flex items-center gap-1 border-b border-border overflow-x-auto"
            >
              {(
                [
                  {
                    key: "participants" as TabKey,
                    label: dict.detail.tabParticipants,
                    icon: Users,
                    count: String(confirmed.length),
                  },
                  {
                    key: "tasks" as TabKey,
                    label: dict.detail.tabTasks,
                    icon: ClipboardList,
                    count: `${completedTasksCount}/${activity.taskItems.length}`,
                  },
                  {
                    key: "finance" as TabKey,
                    label: dict.detail.tabFinance,
                    icon: Wallet,
                    count: String(activity.expenses.length),
                  },
                  {
                    key: "chat" as TabKey,
                    label: dict.detail.tabChat,
                    icon: MessageSquare,
                    count: "",
                  },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.key;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      "relative inline-flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-medium transition-colors cursor-pointer",
                      active ? "text-ink" : "text-ink-muted hover:text-ink"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                    {tab.count !== "" && (
                      <span className="rounded-full bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                        {tab.count}
                      </span>
                    )}
                    {active && (
                      <motion.span
                        layoutId="detail-tab-underline"
                        transition={{ type: "spring", stiffness: 450, damping: 34 }}
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: EASE }}
                className="pt-6"
              >
                {/* TAB 1: PARTICIPANTS */}
                {activeTab === "participants" && (
                  <div className="space-y-5">
                    {payment && activity.feePerPerson > 0 && (
                      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                            <CreditCard className="h-4 w-4 text-accent" />
                            {dict.detail.paymentInfoTitle}
                          </h3>
                          {payment.qrisImageUrl && (
                            <button
                              type="button"
                              onClick={() => setQrOpen(true)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink hover:bg-border/70 transition-colors cursor-pointer"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                              QRIS
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                          {payment.bankName && (
                            <div>
                              <span className="block text-[11px] text-ink-muted">
                                {dict.detail.bankLabel}
                              </span>
                              <span className="text-sm font-semibold text-ink">
                                {payment.bankName}
                              </span>
                            </div>
                          )}
                          {payment.accountNumber && (
                            <div>
                              <span className="block text-[11px] text-ink-muted">
                                {dict.detail.accountLabel}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                                  {payment.accountNumber}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText(
                                      payment.accountNumber!,
                                      dict.common.copied
                                    )
                                  }
                                  className="text-xs font-medium text-accent hover:underline cursor-pointer"
                                >
                                  {dict.common.copy}
                                </button>
                              </div>
                            </div>
                          )}
                          {payment.accountHolder && (
                            <div>
                              <span className="block text-[11px] text-ink-muted">
                                {dict.detail.holderLabel}
                              </span>
                              <span className="text-sm font-semibold text-ink">
                                {payment.accountHolder}
                              </span>
                            </div>
                          )}
                        </div>

                        {(payment.qrisNote || payment.instructions) && (
                          <div className="mt-4 space-y-1 border-t border-border pt-3 text-xs leading-relaxed text-ink-muted">
                            {payment.qrisNote && <p>{payment.qrisNote}</p>}
                            {payment.instructions && <p>{payment.instructions}</p>}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
                      <div className="border-b border-border px-5 py-3.5">
                        <h3 className="text-sm font-semibold text-ink">
                          {dict.participantStatus.CONFIRMED} ({confirmed.length}/
                          {activity.maxQuota})
                        </h3>
                      </div>
                      {confirmed.length === 0 ? (
                        <p className="p-8 text-center text-sm text-ink-muted">
                          {dict.detail.noParticipants}
                        </p>
                      ) : (
                        <ul className="divide-y divide-border/70">
                          {confirmed.map((p, idx) => (
                            <li
                              key={p.id}
                              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-muted font-mono text-xs font-medium text-ink-muted">
                                  {idx + 1}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-ink">
                                    {p.name}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                                    <span className="font-mono">{p.contact}</span>
                                    {p.assignedTask && (
                                      <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-ink">
                                        {p.assignedTask}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                {activity.feePerPerson > 0 && (
                                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                                    {formatCurrency(p.amountPaid, locale)}
                                  </span>
                                )}
                                <PaymentStatusBadge
                                  status={p.paymentStatus}
                                  label={dict.paymentStatus[p.paymentStatus]}
                                />
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {waitlist.length > 0 && (
                      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
                        <div className="border-b border-border bg-warn-soft/60 px-5 py-3.5">
                          <h3 className="text-sm font-semibold text-warn">
                            {dict.detail.waitlistSection} ({waitlist.length})
                          </h3>
                        </div>
                        <ul className="divide-y divide-border/70">
                          {waitlist.map((p, idx) => (
                            <li
                              key={p.id}
                              className="flex items-center justify-between gap-3 px-5 py-3.5"
                            >
                              <div className="flex items-center gap-3">
                                <span className="font-mono text-xs font-semibold text-warn w-7">
                                  W{idx + 1}
                                </span>
                                <div>
                                  <p className="text-sm font-semibold text-ink">
                                    {p.name}
                                  </p>
                                  <p className="font-mono text-xs text-ink-muted">
                                    {p.contact}
                                  </p>
                                </div>
                              </div>
                              <span className="rounded-full border border-warn/25 bg-warn-soft px-2.5 py-0.5 text-[11px] font-medium text-warn">
                                {dict.participantStatus.WAITLIST}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2: TASKS & LOGISTICS */}
                {activeTab === "tasks" && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-lg font-bold text-ink">
                        {dict.detail.tasksTitle}
                      </h3>
                      <p className="text-sm text-ink-muted">
                        {dict.detail.tasksSubtitle}
                      </p>
                    </div>

                    <form onSubmit={handleAddTask} className="flex gap-2">
                      <input
                        type="text"
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder={dict.detail.taskAddPlaceholder}
                        className="h-10 flex-1 rounded-xl border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                      />
                      <button
                        type="submit"
                        disabled={taskBusyId === "new" || newTaskTitle.trim().length < 2}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:opacity-90 dark:bg-white dark:text-slate-900 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" />
                        <span>{dict.detail.taskAddBtn}</span>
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
                            const state = getTaskState(task);
                            const isClaiming = claimingTaskId === task.id;
                            const busy = taskBusyId === task.id;

                            return (
                              <li key={task.id} className="p-4 sm:px-5">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <TaskStateBadge
                                        state={state}
                                        label={dict.taskState[state]}
                                      />
                                      <span
                                        className={cn(
                                          "text-sm font-medium",
                                          task.isCompleted
                                            ? "text-ink-muted line-through"
                                            : "text-ink"
                                        )}
                                      >
                                        {task.title}
                                      </span>
                                    </div>
                                    {task.assigneeName && (
                                      <p className="text-xs text-ink-muted">
                                        {task.assigneeName}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    {state === "AVAILABLE" && !isClaiming && (
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => {
                                          setClaimingTaskId(task.id);
                                          setClaimerName((prev) => prev || user?.name || "");
                                        }}
                                        className="h-8 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                                      >
                                        {dict.detail.taskClaimBtn}
                                      </button>
                                    )}
                                    {state === "CLAIMED" && (
                                      <>
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() =>
                                            patchTask(
                                              task.id,
                                              { isCompleted: true },
                                              dict.taskState.READY
                                            )
                                          }
                                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-ok px-3 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                                        >
                                          <CheckCircle2 className="h-3.5 w-3.5" />
                                          {dict.detail.taskMarkReady}
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() =>
                                            patchTask(
                                              task.id,
                                              {
                                                assigneeName: null,
                                                isCompleted: false,
                                              },
                                              dict.detail.taskUnclaim
                                            )
                                          }
                                          className="h-8 rounded-lg border border-border px-2.5 text-xs text-ink-muted hover:text-ink cursor-pointer"
                                        >
                                          {dict.detail.taskUnclaim}
                                        </button>
                                      </>
                                    )}
                                    {state === "READY" && (
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                          patchTask(task.id, { isCompleted: false })
                                        }
                                        className="h-8 rounded-lg border border-border px-2.5 text-xs text-ink-muted hover:text-ink cursor-pointer"
                                      >
                                        {dict.detail.taskReopen}
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {isClaiming && (
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      if (claimerName.trim().length < 2) return;
                                      patchTask(
                                        task.id,
                                        {
                                          assigneeName: claimerName.trim(),
                                          isCompleted: false,
                                        },
                                        `${task.title} — ${claimerName.trim()}`
                                      );
                                    }}
                                    className="mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row"
                                  >
                                    <input
                                      type="text"
                                      autoFocus
                                      required
                                      value={claimerName}
                                      onChange={(e) => setClaimerName(e.target.value)}
                                      placeholder={dict.detail.taskClaimPrompt}
                                      className="h-9 flex-1 rounded-lg border border-border bg-bg px-3 text-xs text-ink focus:border-accent focus:outline-none"
                                    />
                                    <div className="flex gap-2">
                                      <button
                                        type="submit"
                                        disabled={busy}
                                        className="h-9 rounded-lg bg-accent px-3.5 text-xs font-semibold text-white hover:bg-accent-hover cursor-pointer"
                                      >
                                        {dict.common.confirm}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setClaimingTaskId(null)}
                                        className="h-9 rounded-lg border border-border px-3 text-xs text-ink-muted hover:text-ink cursor-pointer"
                                      >
                                        {dict.common.cancel}
                                      </button>
                                    </div>
                                  </form>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 3: FUND TRANSPARENCY */}
                {activeTab === "finance" && (
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-lg font-bold text-ink">
                        {dict.detail.financeTitle}
                      </h3>
                      <p className="text-sm text-ink-muted">
                        {dict.detail.financeSubtitle}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-5">
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <div>
                          <span className="block text-xs text-ink-muted">
                            {dict.detail.totalCollected}
                          </span>
                          <span className="mt-1 block font-mono text-lg font-bold tabular-nums text-ok">
                            {formatCurrency(finance.totalCollected, locale)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-ink-muted">
                            {dict.detail.totalExpenses}
                          </span>
                          <span className="mt-1 block font-mono text-lg font-bold tabular-nums text-ink">
                            {formatCurrency(finance.totalExpenses, locale)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-ink-muted">
                            {dict.detail.currentBalance}
                          </span>
                          <span
                            className={cn(
                              "mt-1 block font-mono text-lg font-bold tabular-nums",
                              finance.balance >= 0 ? "text-ok" : "text-danger"
                            )}
                          >
                            {formatCurrency(finance.balance, locale)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-ink-muted">
                            {finance.perPersonDelta < 0
                              ? dict.detail.shortagePerPerson
                              : finance.perPersonDelta > 0
                              ? dict.detail.surplusPerPerson
                              : dict.detail.balancedLabel}
                          </span>
                          <span className="mt-1 block font-mono text-lg font-bold tabular-nums text-ink">
                            {formatCurrency(Math.abs(finance.perPersonDelta), locale)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3 border-t border-border pt-4">
                        <div>
                          <div className="mb-1 flex justify-between text-xs text-ink-muted">
                            <span>{dict.detail.totalCollected}</span>
                            <span className="font-mono tabular-nums">
                              {formatCurrency(finance.totalCollected, locale)} /{" "}
                              {formatCurrency(finance.totalTarget, locale)}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-ok transition-all duration-500"
                              style={{ width: `${collectBarPct}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="mb-1 flex justify-between text-xs text-ink-muted">
                            <span>{dict.detail.totalExpenses}</span>
                            <span className="font-mono tabular-nums">
                              {formatCurrency(finance.totalExpenses, locale)}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                            <div
                              className="h-full rounded-full bg-accent transition-all duration-500"
                              style={{ width: `${spendBarPct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
                      <div className="border-b border-border px-5 py-3.5">
                        <h4 className="text-sm font-semibold text-ink">
                          {dict.detail.expenseListTitle} ({activity.expenses.length})
                        </h4>
                      </div>
                      {activity.expenses.length === 0 ? (
                        <p className="p-8 text-center text-sm text-ink-muted">
                          {dict.detail.noExpenses}
                        </p>
                      ) : (
                        <ul className="divide-y divide-border/70">
                          {activity.expenses.map((exp) => (
                            <li
                              key={exp.id}
                              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                            >
                              <div>
                                <p className="text-sm font-medium text-ink">
                                  {exp.title}
                                </p>
                                <p className="text-xs text-ink-muted">
                                  {dict.detail.paidByLabel}: {exp.paidBy}
                                </p>
                              </div>
                              <div className="flex items-center gap-3">
                                {exp.receiptUrl && (
                                  <a
                                    href={exp.receiptUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    {dict.detail.viewReceipt}
                                  </a>
                                )}
                                <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                                  {formatCurrency(exp.amount, locale)}
                                </span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
                {/* TAB 4: IN-APP DISCUSSION CHAT */}
                {activeTab === "chat" && (
                  <ActivityChat slug={activity.slug} isHost={isHost} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* RIGHT STICKY RSVP PANEL */}
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-20 space-y-4">
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">
                  {dict.detail.liveQuota}
                </span>
                <ActivityStatusBadge
                  status={activity.status}
                  label={dict.activityStatus[activity.status]}
                  spotsLeft={spotsLeft}
                />
              </div>

              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="font-mono text-4xl font-bold tabular-nums text-ink">
                  {confirmed.length}
                </span>
                <span className="font-mono text-lg text-ink-muted tabular-nums">
                  / {activity.maxQuota}
                </span>
                <span className="text-xs text-ink-muted ml-1">
                  {dict.common.participantsCount}
                </span>
              </div>

              <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    isFull ? "bg-warn" : "bg-accent"
                  )}
                  style={{ width: `${quotaPct}%` }}
                />
              </div>

              {waitlist.length > 0 && (
                <p className="mt-2.5 text-xs font-medium text-warn">
                  +{waitlist.length} {dict.detail.waitlistQueue}
                </p>
              )}

              <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                <span className="text-xs text-ink-muted">
                  {dict.common.feeLabel}
                </span>
                <span className="font-mono text-base font-bold tabular-nums text-ink">
                  {activity.feePerPerson === 0
                    ? dict.common.free
                    : formatCurrency(activity.feePerPerson, locale)}
                </span>
              </div>

              {isClosed ? (
                <div className="mt-5 rounded-xl bg-surface-muted p-4 text-center">
                  <p className="text-xs font-medium text-ink-muted">
                    {dict.detail.rsvpClosed}
                  </p>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setRsvpModalOpen(true)}
                    className={cn(
                      "mt-5 h-11 w-full rounded-xl text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 cursor-pointer",
                      isFull
                        ? "bg-warn hover:opacity-90"
                        : "bg-accent hover:bg-accent-hover"
                    )}
                  >
                    {isFull
                      ? dict.detail.rsvpWaitlistTitle
                      : dict.detail.rsvpTitle}
                  </button>
                  <p className="mt-3 text-center text-[11px] leading-relaxed text-ink-muted">
                    {dict.detail.alreadyJoinedHint}
                  </p>
                </>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* RSVP Modal Popup */}
      <AnimatePresence>
        {rsvpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRsvpModalOpen(false)}
              className="absolute inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.24, ease: EASE }}
              className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl"
            >
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-ink">
                    {isFull
                      ? dict.detail.rsvpWaitlistTitle
                      : dict.detail.rsvpTitle}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {isFull
                      ? dict.detail.rsvpWaitlistSubtitle
                      : dict.detail.rsvpSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRsvpModalOpen(false)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isFull && (
                <div className="mb-4 rounded-xl border border-warn/25 bg-warn-soft p-3 text-xs text-warn">
                  {dict.detail.quotaFullNotice}
                </div>
              )}

              <form onSubmit={handleRsvp} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                    {dict.detail.fieldName} *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder={dict.detail.fieldNamePlaceholder}
                    className="h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                    {dict.detail.fieldContact} *
                  </label>
                  <input
                    type="text"
                    required
                    value={rsvpContact}
                    onChange={(e) => setRsvpContact(e.target.value)}
                    placeholder={dict.detail.fieldContactPlaceholder}
                    className="h-11 w-full rounded-xl border border-border bg-bg px-3.5 font-mono text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
                  />
                </div>
                {availableTasks.length > 0 && !isFull && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                      {dict.detail.tabTasks} ({dict.common.optional})
                    </label>
                    <select
                      value={selectedTaskId}
                      onChange={(e) => setSelectedTaskId(e.target.value)}
                      className="h-11 w-full rounded-xl border border-border bg-bg px-3 text-sm text-ink focus:border-accent focus:outline-none"
                    >
                      <option value="">—</option>
                      {availableTasks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={rsvpBusy}
                  className={cn(
                    "h-11 w-full rounded-xl text-sm font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer",
                    isFull
                      ? "bg-warn hover:opacity-90"
                      : "bg-accent hover:bg-accent-hover"
                  )}
                >
                  {rsvpBusy
                    ? dict.common.saving
                    : isFull
                    ? dict.detail.rsvpWaitlistSubmit
                    : dict.detail.rsvpSubmit}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* QRIS Modal */}
      <AnimatePresence>
        {qrOpen && payment?.qrisImageUrl && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQrOpen(false)}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-bold text-ink">
                  {dict.detail.qrModalTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setQrOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={payment.qrisImageUrl}
                alt="QRIS"
                className="mx-auto w-full max-w-[280px] rounded-xl border border-border bg-white object-contain"
              />
              {payment.qrisNote && (
                <p className="mt-3 text-center text-xs text-ink-muted">
                  {payment.qrisNote}
                </p>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
