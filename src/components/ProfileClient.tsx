"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpRight,
  LogOut,
  MessageSquare,
  Plus,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { useAuth } from "./AuthProvider";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ActivityStatusBadge, PaymentStatusBadge } from "./StatusBadge";
import { CoverVisual } from "./CoverVisual";
import { alertError, confirmAction, toastSuccess } from "@/lib/alerts";
import { cn, formatDate } from "@/lib/utils";
import type { ActivitySummaryDTO, SerializedUser } from "@/lib/types";
import type { CategoryKey, PaymentStatusKey } from "@/lib/i18n/types";

const ActivityChat = dynamic(
  () => import("./ActivityChat").then((m) => m.ActivityChat),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] items-center justify-center rounded-2xl border border-border bg-surface text-sm text-ink-muted">
        Loading...
      </div>
    ),
  }
);

export interface JoinedActivityItem extends ActivitySummaryDTO {
  myPaymentStatus: PaymentStatusKey;
  myParticipantStatus: "CONFIRMED" | "WAITLIST" | "CANCELLED";
}

export interface ChatRoomItem {
  id: string;
  slug: string;
  title: string;
  category: CategoryKey;
  isHost: boolean;
  messageCount: number;
  lastMessage: string | null;
  lastSender: string | null;
  lastMessageAt: string | null;
}

type ProfileTab = "overview" | "chats";

function formatShortTime(iso: string, locale: "id" | "en"): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function ProfileClient({
  initialUser,
  hostedActivities,
  joinedActivities,
  chatRooms,
}: {
  initialUser: SerializedUser | null;
  hostedActivities: ActivitySummaryDTO[];
  joinedActivities: JoinedActivityItem[];
  chatRooms: ChatRoomItem[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, dict, setLocale } = useLocale();
  const { user, setUser, logout } = useAuth();

  const currentUser = user ?? initialUser;
  const nextPath = searchParams.get("next");
  const tabParam = searchParams.get("tab");
  const roomParam = searchParams.get("room");

  const [activeTab, setActiveTab] = useState<ProfileTab>(
    tabParam === "chat" || tabParam === "chats" ? "chats" : "overview"
  );
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    roomParam ?? null
  );

  // Sync deep-link query params & desktop auto-select first room
  useEffect(() => {
    if (tabParam === "chat" || tabParam === "chats") {
      setActiveTab("chats");
    }
    if (roomParam) {
      setSelectedSlug(roomParam);
    }
  }, [tabParam, roomParam]);

  useEffect(() => {
    if (
      activeTab === "chats" &&
      !selectedSlug &&
      chatRooms.length > 0 &&
      typeof window !== "undefined" &&
      window.innerWidth >= 1024
    ) {
      setSelectedSlug(chatRooms[0].slug);
    }
  }, [activeTab, selectedSlug, chatRooms]);

  const activeRoom = chatRooms.find((r) => r.slug === selectedSlug) ?? null;

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, phone, password, locale };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.error === "INVALID_CREDENTIALS") {
          alertError(dict.profile.loginTitle, dict.profile.authErrorInvalid);
        } else if (data.error === "EMAIL_EXISTS") {
          alertError(dict.profile.registerTitle, dict.profile.authErrorExists);
        } else if (data.error === "TOO_MANY_REQUESTS") {
          alertError(
            locale === "id" ? "Terlalu banyak percobaan" : "Too many attempts",
            locale === "id"
              ? "Tunggu sebentar sebelum mencoba kembali."
              : "Please wait a moment before trying again."
          );
        } else if (data.error === "MFA_REQUIRED" || data.error === "INVALID_MFA_CODE") {
          alertError(
            "MFA Admin",
            locale === "id"
              ? "Kode verifikasi 6 digit diperlukan atau tidak valid."
              : "A valid 6-digit authenticator code is required."
          );
        } else if (data.error === "VALIDATION_ERROR" && mode === "register") {
          alertError(
            dict.profile.registerTitle,
            locale === "id"
              ? "Kata sandi minimal 8 karakter dan mengandung huruf serta angka."
              : "Password must be at least 8 characters and include letters and numbers."
          );
        } else {
          alertError(dict.common.errorGeneric);
        }
        return;
      }

      setUser(data.user);
      if (data.user.locale) {
        setLocale(data.user.locale);
      }
      toastSuccess(
        mode === "login" ? `Halo, ${data.user.name}` : dict.profile.registerBtn
      );

      if (nextPath && nextPath.startsWith("/")) {
        router.push(nextPath);
      }
      router.refresh();
    } catch {
      alertError(dict.common.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    const ok = await confirmAction({
      title:
        locale === "id"
          ? "Yakin mau keluar dari akun?"
          : "Are you sure you want to sign out?",
      text:
        locale === "id"
          ? "Kamu perlu masuk kembali untuk mengelola kegiatan dan mengakses ruang diskusi."
          : "You will need to sign back in to manage events and access your chat rooms.",
      confirmText: dict.nav.signOut,
      cancelText: dict.common.cancel,
      danger: true,
    });
    if (!ok) return;
    await logout();
    toastSuccess(
      locale === "id" ? "Berhasil keluar dari akun" : "Signed out successfully"
    );
    router.refresh();
  };

  const inputClass =
    "h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15";

  if (!currentUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-md px-4 py-12 sm:py-16"
      >
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              {mode === "login"
                ? dict.profile.loginTitle
                : dict.profile.registerTitle}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              {mode === "login"
                ? dict.profile.loginSubtitle
                : dict.profile.registerSubtitle}
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                    {dict.profile.fieldName}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                    {dict.profile.fieldPhone} ({dict.common.optional})
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081234567890"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.profile.fieldEmail}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@giat.app"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.profile.fieldPassword}
              </label>
              <input
                type="password"
                required
                minLength={mode === "register" ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-xl bg-accent text-sm font-semibold text-white shadow-sm hover:bg-accent-hover disabled:opacity-50 transition-colors cursor-pointer"
            >
              {busy
                ? dict.common.loading
                : mode === "login"
                ? dict.profile.loginBtn
                : dict.profile.registerBtn}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
            className="mt-5 block w-full text-center text-xs font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer"
          >
            {mode === "login"
              ? dict.profile.switchToRegister
              : dict.profile.switchToLogin}
          </button>

          {mode === "login" && (
            <div className="mt-6 border-t border-border pt-5">
              <p className="text-xs font-semibold text-ink">
                {dict.profile.demoAccountsTitle}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {dict.profile.demoAccountsDesc}
              </p>
              <div className="mt-3 space-y-2">
                {[
                  { email: "bima@giat.app", label: "Bima · Admin / Open Trip" },
                  { email: "raka@giat.app", label: "Raka · Host / Futsal" },
                  { email: "nadia@giat.app", label: "Nadia · Host / Film" },
                ].map((acc) => (
                  <div
                    key={acc.email}
                    className="flex items-center justify-between rounded-xl border border-border bg-bg px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-medium text-ink">{acc.label}</p>
                      <p className="font-mono text-[11px] text-ink-muted">
                        {acc.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword("giat12345");
                      }}
                      className="rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                    >
                      {dict.profile.useDemo}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            {dict.profile.title}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">{dict.profile.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {currentUser.role === "ADMIN" && (
            <Link
              href="/admin"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:opacity-90 dark:bg-white dark:text-slate-900 transition-opacity"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {dict.nav.signOut}
          </button>
        </div>
      </header>

      {/* Profile Sub-Menu Tabs (Ringkasan | Diskusi) */}
      <div className="mb-8 flex items-center gap-1 border-b border-border">
        {(
          [
            {
              key: "overview" as ProfileTab,
              label: dict.profile.tabOverview,
              icon: UserIcon,
              count: "",
            },
            {
              key: "chats" as ProfileTab,
              label: dict.profile.tabChats,
              icon: MessageSquare,
              count: String(chatRooms.length),
            },
          ] as const
        ).map((item) => {
          const active = activeTab === item.key;
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={cn(
                "relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors cursor-pointer",
                active ? "text-ink" : "text-ink-muted hover:text-ink"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {item.count !== "" && (
                <span className="rounded-full bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
                  {item.count}
                </span>
              )}
              {active && (
                <motion.span
                  layoutId="profile-tab-underline"
                  transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                />
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "overview" ? (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <section className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm md:col-span-2">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-ink">
                        {currentUser.name}
                      </h2>
                      <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-ink-muted">
                        {currentUser.role}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-ink-muted">
                      {currentUser.email}
                      {currentUser.phone ? ` · ${currentUser.phone}` : ""}
                    </p>
                    <p className="mt-2 text-xs text-ink-muted">
                      {dict.profile.memberSince}:{" "}
                      {formatDate(currentUser.createdAt, locale)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-sm">
                <div>
                  <span className="block text-xs font-semibold text-ink">
                    {dict.profile.languagePreference}
                  </span>
                  <p className="mt-1 text-xs text-ink-muted">
                    Indonesia / English
                  </p>
                </div>
                <div className="mt-4">
                  <LanguageSwitcher idPrefix="profile" />
                </div>
              </div>
            </section>

            <section className="mb-10">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-ink">
                  {dict.profile.hostedTitle} ({hostedActivities.length})
                </h2>
                <Link
                  href="/create"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-semibold text-white hover:bg-accent-hover transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {dict.nav.create}
                </Link>
              </div>

              {hostedActivities.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-8 text-center">
                  <p className="text-sm text-ink-muted">{dict.profile.noHosted}</p>
                  <Link
                    href="/create"
                    className="mt-4 inline-flex h-9 items-center rounded-xl bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover"
                  >
                    {dict.profile.createFirstCta}
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
                  {hostedActivities.map((act) => (
                    <div
                      key={act.id}
                      className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <ActivityStatusBadge
                            status={act.status}
                            label={dict.activityStatus[act.status]}
                          />
                          <span className="text-xs text-ink-muted">
                            {formatDate(act.eventDate, locale)}
                          </span>
                        </div>
                        <Link
                          href={`/g/${act.slug}`}
                          className="block text-base font-bold text-ink hover:text-accent transition-colors"
                        >
                          {act.title}
                        </Link>
                        <p className="font-mono text-xs text-ink-muted tabular-nums">
                          {act.confirmedCount}/{act.maxQuota}{" "}
                          {dict.common.participantsCount}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSlug(act.slug);
                            setActiveTab("chats");
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          {dict.profile.tabChats}
                        </button>
                        <Link
                          href={`/g/${act.slug}/manage`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:opacity-90 dark:bg-white dark:text-slate-900 transition-opacity"
                        >
                          <Settings className="h-3.5 w-3.5" />
                          {dict.common.manage}
                        </Link>
                        <Link
                          href={`/g/${act.slug}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-ink-muted hover:text-ink hover:bg-surface-muted"
                          aria-label={dict.common.viewDetail}
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="mb-4 text-lg font-bold text-ink">
                {dict.profile.joinedTitle} ({joinedActivities.length})
              </h2>

              {joinedActivities.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-8 text-center">
                  <p className="text-sm text-ink-muted">{dict.profile.noJoined}</p>
                  <Link
                    href="/explore"
                    className="mt-4 inline-flex h-9 items-center rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-surface-muted"
                  >
                    {dict.profile.exploreCta}
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
                  {joinedActivities.map((act) => (
                    <div
                      key={act.id}
                      className="flex flex-col gap-3 p-5 transition-colors hover:bg-surface-muted/40 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <Link href={`/g/${act.slug}`} className="space-y-1 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold text-accent">
                            {dict.participantStatus[act.myParticipantStatus]}
                          </span>
                          <span className="text-xs text-ink-muted">
                            {formatDate(act.eventDate, locale)}
                          </span>
                        </div>
                        <p className="text-base font-bold text-ink truncate">
                          {act.title}
                        </p>
                        <p className="text-xs text-ink-muted truncate">
                          {act.location}
                        </p>
                      </Link>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSlug(act.slug);
                            setActiveTab("chats");
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>{dict.profile.tabChats}</span>
                        </button>
                        <PaymentStatusBadge
                          status={act.myPaymentStatus}
                          label={dict.paymentStatus[act.myPaymentStatus]}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </motion.div>
        ) : (
          /* =========================================================
             TAB: DISKUSI — UNIFIED CHAT INBOX HUB
             ========================================================= */
          <motion.div
            key="chats"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            {chatRooms.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-12 text-center">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-muted text-ink-muted">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <p className="text-base font-semibold text-ink">
                  {dict.profile.chatRoomsEmptyTitle}
                </p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-ink-muted">
                  {dict.profile.chatRoomsEmptyDesc}
                </p>
                <div className="mt-6 flex justify-center gap-3">
                  <Link
                    href="/explore"
                    className="inline-flex h-10 items-center rounded-xl bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover"
                  >
                    {dict.profile.exploreCta}
                  </Link>
                  <Link
                    href="/create"
                    className="inline-flex h-10 items-center rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-ink hover:bg-surface-muted"
                  >
                    {dict.home.ctaCreate}
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Room List Sidebar */}
                <aside
                  className={cn(
                    "lg:col-span-4",
                    activeRoom ? "hidden lg:block" : "block"
                  )}
                >
                  <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
                    <div className="border-b border-border px-4 py-3.5">
                      <h2 className="text-sm font-semibold text-ink">
                        {dict.profile.chatRoomsTitle}
                      </h2>
                    </div>

                    <ul className="max-h-[520px] divide-y divide-border/70 overflow-y-auto">
                      {chatRooms.map((room) => {
                        const selected = activeRoom?.slug === room.slug;
                        return (
                          <li key={room.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedSlug(room.slug)}
                              className={cn(
                                "relative flex w-full items-start gap-3 p-4 text-left transition-colors cursor-pointer",
                                selected
                                  ? "bg-accent-soft/70"
                                  : "hover:bg-surface-muted/60"
                              )}
                            >
                              {selected && (
                                <span className="absolute bottom-0 left-0 top-0 w-1 bg-accent" />
                              )}

                              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-border/60">
                                <CoverVisual category={room.category} />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="truncate text-sm font-semibold text-ink">
                                    {room.title}
                                  </p>
                                  {room.lastMessageAt && (
                                    <span className="shrink-0 font-mono text-[10px] text-ink-muted tabular-nums">
                                      {formatShortTime(room.lastMessageAt, locale)}
                                    </span>
                                  )}
                                </div>

                                <div className="mt-1 flex items-center gap-1.5">
                                  <span
                                    className={cn(
                                      "rounded-full px-1.5 py-0 text-[10px] font-semibold",
                                      room.isHost
                                        ? "bg-accent-soft text-accent"
                                        : "bg-surface-muted text-ink-muted"
                                    )}
                                  >
                                    {room.isHost
                                      ? dict.profile.chatRoleHost
                                      : dict.profile.chatRoleMember}
                                  </span>
                                  {room.messageCount > 0 && (
                                    <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                                      {room.messageCount} {locale === "id" ? "pesan" : "msgs"}
                                    </span>
                                  )}
                                </div>

                                <p className="mt-1 truncate text-xs text-ink-muted">
                                  {room.lastMessage
                                    ? `${room.lastSender ? `${room.lastSender}: ` : ""}${room.lastMessage}`
                                    : dict.profile.chatNoMessagesYet}
                                </p>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </aside>

                {/* Active Chat Room Panel */}
                <div
                  className={cn(
                    "lg:col-span-8",
                    activeRoom ? "block" : "hidden lg:block"
                  )}
                >
                  {activeRoom ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-sm">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => setSelectedSlug(null)}
                            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-medium text-ink hover:bg-surface-muted lg:hidden cursor-pointer"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>{dict.profile.chatBackToRooms}</span>
                          </button>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-ink">
                              {activeRoom.title}
                            </p>
                          </div>
                        </div>

                        <Link
                          href={`/g/${activeRoom.slug}`}
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border bg-bg px-3 text-xs font-medium text-ink hover:bg-surface-muted transition-colors"
                        >
                          <span>{dict.profile.chatOpenEvent}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>

                      <ActivityChat
                        key={activeRoom.slug}
                        slug={activeRoom.slug}
                        isHost={activeRoom.isHost}
                      />
                    </div>
                  ) : (
                    <div className="flex h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface p-8 text-center">
                      <MessageSquare className="mb-3 h-8 w-8 text-ink-muted/60" />
                      <p className="max-w-xs text-sm text-ink-muted">
                        {dict.profile.chatSelectRoom}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
