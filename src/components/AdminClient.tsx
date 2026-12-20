"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Lock,
  MessageSquare,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { alertError, confirmAction, toastSuccess } from "@/lib/alerts";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { ActivityStatusBadge } from "./StatusBadge";
import type { ActivityStatusKey, CategoryKey } from "@/lib/i18n/types";

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  locale: "id" | "en";
  role: "USER" | "ADMIN";
  hostedCount: number;
  joinedCount: number;
  createdAt: string;
}

export interface AdminActivityRow {
  id: string;
  slug: string;
  title: string;
  category: CategoryKey;
  status: ActivityStatusKey;
  maxQuota: number;
  feePerPerson: number;
  eventDate: string;
  createdAt: string;
  hostName: string;
  hostEmail: string;
  confirmedCount: number;
  waitlistCount: number;
  collected: number;
  spent: number;
}

export interface AdminMessageRow {
  id: string;
  senderName: string;
  isHost: boolean;
  content: string;
  createdAt: string;
  activitySlug: string;
  activityTitle: string;
}

export interface AdminData {
  stats: {
    totalUsers: number;
    adminCount: number;
    totalActivities: number;
    openActivities: number;
    totalParticipants: number;
    totalConfirmed: number;
    totalCollected: number;
    totalExpenses: number;
    totalMessages: number;
  };
  system: {
    nodeEnv: string;
    dbConnected: boolean;
    authSecretConfigured: boolean;
    mfaEnabled: boolean;
    webhookSecretConfigured: boolean;
    sourceMapsDisabled: boolean;
    bcryptCost: number;
  };
  users: AdminUserRow[];
  activities: AdminActivityRow[];
  messages: AdminMessageRow[];
}

type AdminTab = "overview" | "users" | "activities" | "messages";

export function AdminClient({
  authorized,
  currentUserId,
  data,
}: {
  authorized: boolean;
  currentUserId: string | null;
  data: AdminData | null;
}) {
  const { locale, dict } = useLocale();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [users, setUsers] = useState<AdminUserRow[]>(data?.users ?? []);
  const [activities, setActivities] = useState<AdminActivityRow[]>(
    data?.activities ?? []
  );
  const [messages, setMessages] = useState<AdminMessageRow[]>(
    data?.messages ?? []
  );

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, query]);

  const filteredActivities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activities;
    return activities.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.hostName.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q)
    );
  }, [activities, query]);

  const filteredMessages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.content.toLowerCase().includes(q) ||
        m.senderName.toLowerCase().includes(q) ||
        m.activityTitle.toLowerCase().includes(q)
    );
  }, [messages, query]);

  if (!authorized || !data) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-soft text-danger">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          {locale === "id" ? "Akses Khusus Admin" : "Admin Access Only"}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {locale === "id"
            ? "Halaman developer & manajemen sistem ini hanya dapat diakses oleh akun dengan peran ADMIN."
            : "This developer and system console is restricted to ADMIN accounts."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-surface-muted"
          >
            {locale === "id" ? "Beranda" : "Home"}
          </Link>
          <Link
            href="/profile?next=/admin"
            className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            {dict.nav.signIn}
          </Link>
        </div>
      </div>
    );
  }

  const handleToggleRole = async (u: AdminUserRow) => {
    const nextRole = u.role === "ADMIN" ? "USER" : "ADMIN";
    const ok = await confirmAction({
      title:
        locale === "id"
          ? `Ubah peran ${u.name} menjadi ${nextRole}?`
          : `Change ${u.name}'s role to ${nextRole}?`,
      confirmText: locale === "id" ? "Ubah Peran" : "Change Role",
      cancelText: dict.common.cancel,
      danger: nextRole === "USER",
    });
    if (!ok) return;

    setBusyId(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      if (!res.ok) {
        alertError(dict.common.errorGeneric);
        return;
      }
      setUsers((prev) =>
        prev.map((row) => (row.id === u.id ? { ...row, role: nextRole } : row))
      );
      toastSuccess(
        locale === "id"
          ? `Peran diubah ke ${nextRole}`
          : `Role updated to ${nextRole}`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (u: AdminUserRow) => {
    const ok = await confirmAction({
      title:
        locale === "id" ? `Hapus akun ${u.name}?` : `Delete ${u.name}'s account?`,
      text:
        locale === "id"
          ? "Semua kegiatan yang dimiliki pengguna ini juga akan ikut terhapus."
          : "All activities hosted by this user will also be removed.",
      confirmText: dict.common.delete,
      cancelText: dict.common.cancel,
      danger: true,
    });
    if (!ok) return;

    setBusyId(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
      if (!res.ok) {
        alertError(dict.common.errorGeneric);
        return;
      }
      setUsers((prev) => prev.filter((row) => row.id !== u.id));
      toastSuccess(locale === "id" ? "Akun dihapus" : "Account deleted");
    } finally {
      setBusyId(null);
    }
  };

  const handleChangeActivityStatus = async (
    act: AdminActivityRow,
    nextStatus: ActivityStatusKey
  ) => {
    setBusyId(act.id);
    try {
      const res = await fetch(`/api/activities/${act.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        alertError(dict.common.errorGeneric);
        return;
      }
      setActivities((prev) =>
        prev.map((row) =>
          row.id === act.id ? { ...row, status: nextStatus } : row
        )
      );
      toastSuccess(dict.manage.activityUpdated);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteActivity = async (act: AdminActivityRow) => {
    const ok = await confirmAction({
      title:
        locale === "id" ? `Hapus "${act.title}"?` : `Delete "${act.title}"?`,
      text: dict.manage.deleteActivityDesc,
      confirmText: dict.manage.deleteActivityBtn,
      cancelText: dict.common.cancel,
      danger: true,
    });
    if (!ok) return;

    setBusyId(act.id);
    try {
      const res = await fetch(`/api/activities/${act.slug}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        alertError(dict.common.errorGeneric);
        return;
      }
      setActivities((prev) => prev.filter((row) => row.id !== act.id));
      setMessages((prev) =>
        prev.filter((m) => m.activitySlug !== act.slug)
      );
      toastSuccess(locale === "id" ? "Kegiatan dihapus" : "Activity deleted");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteMessage = async (msg: AdminMessageRow) => {
    const ok = await confirmAction({
      title: dict.detail.chatDeleteConfirm,
      confirmText: dict.common.delete,
      cancelText: dict.common.cancel,
      danger: true,
    });
    if (!ok) return;

    setBusyId(msg.id);
    try {
      const res = await fetch(
        `/api/activities/${msg.activitySlug}/messages/${msg.id}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        alertError(dict.common.errorGeneric);
        return;
      }
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      toastSuccess(dict.detail.chatDeleted);
    } finally {
      setBusyId(null);
    }
  };

  const securityChecks = [
    {
      label: "PostgreSQL Database",
      ok: data.system.dbConnected,
      detail: data.system.dbConnected ? "Connected" : "Offline",
    },
    {
      label: "JWT AUTH_SECRET (≥ 32 chars)",
      ok: data.system.authSecretConfigured,
      detail: data.system.authSecretConfigured ? "Configured" : "Set stronger secret in .env",
    },
    {
      label: "Admin MFA (TOTP)",
      ok: data.system.mfaEnabled,
      detail: data.system.mfaEnabled ? "Enabled" : "Optional (ADMIN_MFA_REQUIRED=false)",
    },
    {
      label: "Password Hashing (bcrypt)",
      ok: data.system.bcryptCost >= 12,
      detail: `Cost factor ${data.system.bcryptCost}`,
    },
    {
      label: "Production Source Maps",
      ok: data.system.sourceMapsDisabled,
      detail: "Disabled (false)",
    },
    {
      label: "Webhook HMAC Secret",
      ok: data.system.webhookSecretConfigured,
      detail: data.system.webhookSecretConfigured ? "Configured" : "Not configured yet",
    },
  ];

  const kpiCards = [
    {
      label: locale === "id" ? "Pengguna" : "Users",
      value: String(users.length),
      sub: `${users.filter((u) => u.role === "ADMIN").length} admin`,
      icon: Users,
    },
    {
      label: locale === "id" ? "Kegiatan" : "Activities",
      value: String(activities.length),
      sub: `${activities.filter((a) => a.status === "OPEN").length} open`,
      icon: Activity,
    },
    {
      label: locale === "id" ? "Dana terkumpul" : "Funds collected",
      value: formatCurrency(data.stats.totalCollected, locale),
      sub: `${formatCurrency(data.stats.totalExpenses, locale)} spent`,
      icon: Wallet,
    },
    {
      label: locale === "id" ? "Pesan chat" : "Chat messages",
      value: String(messages.length),
      sub: locale === "id" ? "terbaru dimuat" : "latest loaded",
      icon: MessageSquare,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12"
    >
      {/* Header */}
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold text-accent">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin / Developer Console
          </span>
          <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-ink">
            {locale === "id" ? "Panel Kontrol Sistem" : "System Control Panel"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {locale === "id"
              ? "Pantau pengguna, kegiatan, moderasi diskusi, dan kesiapan keamanan platform."
              : "Monitor users, events, chat moderation, and platform security readiness."}
          </p>
        </div>

        <span className="inline-flex h-8 items-center gap-2 rounded-full border border-border bg-surface px-3 font-mono text-[11px] font-medium text-ink-muted self-start sm:self-auto">
          <span className="h-2 w-2 rounded-full bg-ok" />
          ENV: {data.system.nodeEnv}
        </span>
      </header>

      {/* KPI Cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
            >
              <div className="flex items-center justify-between text-ink-muted">
                <span className="text-xs font-medium">{card.label}</span>
                <Icon className="h-4 w-4 text-accent" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink truncate">
                {card.value}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                {card.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Tabs + Search */}
      <div className="mb-6 flex flex-col gap-3 border-b border-border sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
          {(
            [
              {
                key: "overview" as AdminTab,
                label: locale === "id" ? "Ringkasan & Keamanan" : "Overview & Security",
              },
              {
                key: "users" as AdminTab,
                label: `${locale === "id" ? "Pengguna" : "Users"} (${users.length})`,
              },
              {
                key: "activities" as AdminTab,
                label: `${locale === "id" ? "Kegiatan" : "Activities"} (${activities.length})`,
              },
              {
                key: "messages" as AdminTab,
                label: `${locale === "id" ? "Moderasi Chat" : "Chat Mod"} (${messages.length})`,
              },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  setQuery("");
                }}
                className={cn(
                  "relative shrink-0 px-4 py-3 text-sm font-medium transition-colors cursor-pointer",
                  active ? "text-ink" : "text-ink-muted hover:text-ink"
                )}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="admin-tab-underline"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                  />
                )}
              </button>
            );
          })}
        </div>

        {tab !== "overview" && (
          <div className="relative mb-2 sm:mb-1 w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={locale === "id" ? "Cari..." : "Search..."}
              className="h-9 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* TAB: OVERVIEW & SECURITY */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h2 className="text-base font-bold text-ink">
              {locale === "id" ? "Checklist Keamanan Runtime" : "Runtime Security Checklist"}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              {locale === "id"
                ? "Status konfigurasi tanpa menampilkan nilai secret."
                : "Configuration checks without exposing secret values."}
            </p>
            <ul className="mt-5 divide-y divide-border/70">
              {securityChecks.map((chk) => (
                <li
                  key={chk.label}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-ink">{chk.label}</p>
                    <p className="text-xs text-ink-muted">{chk.detail}</p>
                  </div>
                  {chk.ok ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-0.5 text-[11px] font-semibold text-ok">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      OK
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2.5 py-0.5 text-[11px] font-semibold text-warn">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Notice
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">
                  {locale === "id" ? "Kegiatan Terbaru" : "Recent Activities"}
                </h2>
                <button
                  type="button"
                  onClick={() => setTab("activities")}
                  className="text-xs font-medium text-accent hover:underline cursor-pointer"
                >
                  {locale === "id" ? "Lihat semua" : "View all"}
                </button>
              </div>
              <ul className="divide-y divide-border/70">
                {activities.slice(0, 4).map((act) => (
                  <li
                    key={act.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/g/${act.slug}`}
                        className="block truncate text-sm font-semibold text-ink hover:text-accent"
                      >
                        {act.title}
                      </Link>
                      <p className="text-xs text-ink-muted">
                        {act.hostName} · {act.confirmedCount}/{act.maxQuota}
                      </p>
                    </div>
                    <ActivityStatusBadge
                      status={act.status}
                      label={dict.activityStatus[act.status]}
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
              <h2 className="text-base font-bold text-ink">
                {locale === "id" ? "Ringkasan Operasional" : "Operational Summary"}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="block text-xs text-ink-muted">
                    {locale === "id" ? "Total RSVP" : "Total RSVPs"}
                  </span>
                  <span className="font-mono text-lg font-bold text-ink tabular-nums">
                    {data.stats.totalParticipants}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-ink-muted">
                    {locale === "id" ? "Terkonfirmasi" : "Confirmed"}
                  </span>
                  <span className="font-mono text-lg font-bold text-ok tabular-nums">
                    {data.stats.totalConfirmed}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: USERS */}
      {tab === "users" && (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted/50 text-xs font-semibold text-ink-muted">
                <tr>
                  <th className="px-5 py-3">{locale === "id" ? "Pengguna" : "User"}</th>
                  <th className="px-5 py-3">{locale === "id" ? "Peran" : "Role"}</th>
                  <th className="px-5 py-3">{locale === "id" ? "Aktivitas" : "Activity"}</th>
                  <th className="px-5 py-3">{locale === "id" ? "Bergabung" : "Joined"}</th>
                  <th className="px-5 py-3 text-right">{locale === "id" ? "Aksi" : "Actions"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUserId;
                  return (
                    <tr key={u.id} className="hover:bg-surface-muted/30">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink">
                          {u.name}
                          {isSelf && (
                            <span className="ml-2 rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                              you
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-xs text-ink-muted">{u.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase",
                            u.role === "ADMIN"
                              ? "bg-accent-soft text-accent"
                              : "bg-surface-muted text-ink-muted"
                          )}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-ink-muted tabular-nums">
                        {u.hostedCount} host · {u.joinedCount} join
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-muted whitespace-nowrap">
                        {formatDate(u.createdAt, locale)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {!isSelf && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => handleToggleRole(u)}
                              className="h-8 rounded-lg border border-border bg-bg px-2.5 text-xs font-medium text-ink hover:bg-surface-muted cursor-pointer"
                            >
                              {u.role === "ADMIN" ? "→ USER" : "→ ADMIN"}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === u.id}
                              onClick={() => handleDeleteUser(u)}
                              aria-label={dict.common.delete}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: ACTIVITIES */}
      {tab === "activities" && (
        <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          {filteredActivities.map((act) => (
            <div
              key={act.id}
              className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ActivityStatusBadge
                    status={act.status}
                    label={dict.activityStatus[act.status]}
                  />
                  <span className="text-xs text-ink-muted">
                    {dict.categories[act.category]} · {act.hostName}
                  </span>
                </div>
                <Link
                  href={`/g/${act.slug}`}
                  className="block truncate text-base font-bold text-ink hover:text-accent"
                >
                  {act.title}
                </Link>
                <p className="font-mono text-xs text-ink-muted tabular-nums">
                  {act.confirmedCount}/{act.maxQuota} ·{" "}
                  {formatCurrency(act.collected, locale)} /{" "}
                  {formatCurrency(act.spent, locale)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={act.status}
                  disabled={busyId === act.id}
                  onChange={(e) =>
                    handleChangeActivityStatus(
                      act,
                      e.target.value as ActivityStatusKey
                    )
                  }
                  className="h-9 rounded-lg border border-border bg-bg px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  <option value="OPEN">{dict.activityStatus.OPEN}</option>
                  <option value="FULL">{dict.activityStatus.FULL}</option>
                  <option value="CLOSED">{dict.activityStatus.CLOSED}</option>
                  <option value="COMPLETED">{dict.activityStatus.COMPLETED}</option>
                </select>

                <Link
                  href={`/g/${act.slug}/manage`}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-bg px-3 text-xs font-medium text-ink hover:bg-surface-muted"
                >
                  <Settings className="h-3.5 w-3.5" />
                  {dict.common.manage}
                </Link>

                <Link
                  href={`/g/${act.slug}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-ink-muted hover:text-ink"
                  aria-label={dict.common.viewDetail}
                >
                  <ArrowUpRight className="h-4 w-4" />
                </Link>

                <button
                  type="button"
                  disabled={busyId === act.id}
                  onClick={() => handleDeleteActivity(act)}
                  aria-label={dict.common.delete}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: CHAT MODERATION */}
      {tab === "messages" && (
        <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          {filteredMessages.length === 0 ? (
            <p className="p-10 text-center text-sm text-ink-muted">
              {dict.detail.chatEmpty}
            </p>
          ) : (
            filteredMessages.map((msg) => (
              <div
                key={msg.id}
                className="flex items-start justify-between gap-4 p-4 sm:px-5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-ink">
                      {msg.senderName}
                    </span>
                    {msg.isHost && (
                      <span className="rounded-full bg-accent-soft px-1.5 py-0 text-[10px] font-semibold text-accent">
                        Host
                      </span>
                    )}
                    <span className="text-ink-muted">·</span>
                    <Link
                      href={`/g/${msg.activitySlug}`}
                      className="truncate text-accent hover:underline"
                    >
                      {msg.activityTitle}
                    </Link>
                    <span className="font-mono text-[10px] text-ink-muted">
                      {formatDate(msg.createdAt, locale)}
                    </span>
                  </div>
                  <p className="text-sm text-ink whitespace-pre-wrap break-words">
                    {msg.content}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyId === msg.id}
                  onClick={() => handleDeleteMessage(msg)}
                  aria-label={dict.common.delete}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </motion.div>
  );
}
