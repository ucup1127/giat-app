"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ImagePlus, Trash2 } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { useAuth } from "./AuthProvider";
import { alertError, toastSuccess } from "@/lib/alerts";
import { cn } from "@/lib/utils";
import type { CategoryKey } from "@/lib/i18n/types";

const CATEGORIES: CategoryKey[] = [
  "TRIP",
  "SPORTS",
  "TOURING",
  "CREATIVE",
  "MEETUP",
  "OTHER",
];

const TEMPLATE_PRESETS: Partial<
  Record<
    CategoryKey,
    { maxQuota: number; feePerPerson: number; titleId: string; titleEn: string }
  >
> = {
  TRIP: {
    maxQuota: 15,
    feePerPerson: 285000,
    titleId: "Open Trip — ",
    titleEn: "Open Trip — ",
  },
  TOURING: {
    maxQuota: 16,
    feePerPerson: 75000,
    titleId: "Touring Akhir Pekan — ",
    titleEn: "Weekend Ride — ",
  },
  SPORTS: {
    maxQuota: 12,
    feePerPerson: 45000,
    titleId: "Main Bareng — ",
    titleEn: "Group Session — ",
  },
  CREATIVE: {
    maxQuota: 10,
    feePerPerson: 120000,
    titleId: "Proyek Kolektif — ",
    titleEn: "Creative Shoot — ",
  },
};

export function CreateActivityClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, dict } = useLocale();
  const { user } = useAuth();

  const defaultDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryKey>("TRIP");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState("08:00");
  const [location, setLocation] = useState("");
  const [maxQuota, setMaxQuota] = useState("12");
  const [feePerPerson, setFeePerPerson] = useState("0");

  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState(user?.name ?? "");
  const [qrisImageUrl, setQrisImageUrl] = useState("");
  const [qrisNote, setQrisNote] = useState("");
  const [instructions, setInstructions] = useState("");

  const [presetBadge, setPresetBadge] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const tpl = searchParams.get("template") as CategoryKey | null;
    if (tpl && CATEGORIES.includes(tpl)) {
      setCategory(tpl);
      const preset = TEMPLATE_PRESETS[tpl];
      if (preset) {
        setMaxQuota(String(preset.maxQuota));
        setFeePerPerson(String(preset.feePerPerson));
        setTitle((prev) =>
          prev ? prev : locale === "id" ? preset.titleId : preset.titleEn
        );
        setPresetBadge(dict.categories[tpl]);
      }
    }
  }, [searchParams, locale, dict.categories]);

  useEffect(() => {
    if (user?.name && !accountHolder) {
      setAccountHolder(user.name);
    }
  }, [user, accountHolder]);

  const handleQrisFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
    if (!allowedTypes.has(file.type)) {
      alertError("Format tidak sesuai", "Hanya file PNG, JPG, atau WebP yang diizinkan (SVG ditolak).");
      return;
    }
    if (file.size > 1_500_000) {
      alertError("Ukuran terlalu besar", "Ukuran gambar QRIS maksimal 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setQrisImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      router.push("/profile?next=/create");
      return;
    }

    if (title.trim().length < 4) {
      alertError(dict.create.fieldTitle, dict.create.validationTitleMin);
      return;
    }
    if (description.trim().length < 10) {
      alertError(dict.create.fieldDescription, dict.create.validationDescMin);
      return;
    }
    if (!date || !time) {
      alertError(dict.create.fieldDate, dict.create.validationDateReq);
      return;
    }
    if (location.trim().length < 2) {
      alertError(dict.create.fieldLocation, dict.create.validationLocationReq);
      return;
    }

    const quotaNum = Number(maxQuota);
    const feeNum = Number(feePerPerson || 0);
    if (!Number.isInteger(quotaNum) || quotaNum < 1) {
      alertError(dict.create.fieldQuota, dict.create.validationQuotaMin);
      return;
    }
    if (Number.isNaN(feeNum) || feeNum < 0) {
      alertError(dict.create.fieldFee, dict.create.validationFeeMin);
      return;
    }

    const combinedDate = new Date(`${date}T${time}:00`);
    if (Number.isNaN(combinedDate.getTime())) {
      alertError(dict.create.fieldDate, dict.create.validationDateReq);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          category,
          description: description.trim(),
          location: location.trim(),
          eventDate: combinedDate.toISOString(),
          maxQuota: quotaNum,
          feePerPerson: Math.round(feeNum),
          paymentInfo: {
            bankName: bankName.trim(),
            accountNumber: accountNumber.trim(),
            accountHolder: accountHolder.trim(),
            qrisImageUrl: qrisImageUrl.trim(),
            qrisNote: qrisNote.trim(),
            instructions: instructions.trim(),
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/profile?next=/create");
          return;
        }
        alertError(dict.common.errorGeneric);
        return;
      }

      toastSuccess("Kegiatan berhasil dipublikasikan");
      router.push(`/g/${data.activity.slug}`);
      router.refresh();
    } catch {
      alertError(dict.common.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12"
    >
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{dict.common.back}</span>
      </Link>

      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {dict.create.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
          {dict.create.subtitle}
        </p>
        {presetBadge && (
          <span className="mt-3 inline-flex items-center rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
            {dict.create.presetApplied} {presetBadge}
          </span>
        )}
      </header>

      {!user && (
        <div className="mb-8 flex flex-col gap-4 rounded-2xl border border-accent/25 bg-accent-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              {dict.create.authNoticeTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {dict.create.authNoticeDesc}
            </p>
          </div>
          <Link
            href="/profile?next=/create"
            className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover transition-colors"
          >
            {dict.create.authNoticeCta}
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1 */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
          <h2 className="mb-5 text-sm font-semibold text-ink">
            {dict.create.sectionBasic}
          </h2>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldTitle} *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={dict.create.fieldTitlePlaceholder}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-ink-muted">
                {dict.create.fieldCategory} *
              </label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={cn(
                        "h-9 rounded-full border px-4 text-xs font-medium transition-all cursor-pointer",
                        active
                          ? "border-slate-900 bg-slate-900 text-white dark:border-accent dark:bg-accent"
                          : "border-border bg-bg text-ink-muted hover:text-ink hover:border-border-strong"
                      )}
                    >
                      {dict.categories[cat]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldDescription} *
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={dict.create.fieldDescriptionPlaceholder}
                className="w-full rounded-xl border border-border bg-bg p-3.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
            </div>
          </div>
        </section>

        {/* Section 2 */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
          <h2 className="mb-5 text-sm font-semibold text-ink">
            {dict.create.sectionLogistics}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldDate} *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={cn(inputClass, "font-mono")}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldTime} *
              </label>
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className={cn(inputClass, "font-mono")}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldLocation} *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={dict.create.fieldLocationPlaceholder}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldQuota} *
              </label>
              <input
                type="number"
                required
                min={1}
                max={500}
                value={maxQuota}
                onChange={(e) => setMaxQuota(e.target.value)}
                className={cn(inputClass, "font-mono tabular-nums")}
              />
              <p className="mt-1.5 text-[11px] text-ink-muted">
                {dict.create.fieldQuotaHint}
              </p>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldFee}
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={feePerPerson}
                onChange={(e) => setFeePerPerson(e.target.value)}
                className={cn(inputClass, "font-mono tabular-nums")}
              />
              <p className="mt-1.5 text-[11px] text-ink-muted">
                {dict.create.fieldFeeHint}
              </p>
            </div>
          </div>
        </section>

        {/* Section 3 */}
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
          <h2 className="mb-5 text-sm font-semibold text-ink">
            {dict.create.sectionPayment}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldBankName}
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder={dict.create.fieldBankNamePlaceholder}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldAccountNumber}
              </label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder={dict.create.fieldAccountNumberPlaceholder}
                className={cn(inputClass, "font-mono")}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldAccountHolder}
              </label>
              <input
                type="text"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                placeholder={dict.create.fieldAccountHolderPlaceholder}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldQrisUrl}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={qrisImageUrl.startsWith("data:") ? "" : qrisImageUrl}
                  onChange={(e) => setQrisImageUrl(e.target.value)}
                  placeholder={dict.create.fieldQrisUrlPlaceholder}
                  className={cn(inputClass, "flex-1")}
                />
                <label className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-surface-muted px-4 text-xs font-semibold text-ink hover:bg-border/60 transition-colors">
                  <ImagePlus className="h-4 w-4" />
                  <span>{dict.create.uploadQris}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleQrisFile}
                    className="sr-only"
                  />
                </label>
              </div>
              {qrisImageUrl && (
                <div className="mt-3 flex items-center gap-4 rounded-xl border border-border bg-bg p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrisImageUrl}
                    alt="QRIS Preview"
                    className="h-20 w-20 rounded-lg border border-border object-contain bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setQrisImageUrl("")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 bg-danger-soft px-3 py-1.5 text-xs font-semibold text-danger cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {dict.create.removeQris}
                  </button>
                </div>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldQrisNote}
              </label>
              <input
                type="text"
                value={qrisNote}
                onChange={(e) => setQrisNote(e.target.value)}
                placeholder={dict.create.fieldQrisNotePlaceholder}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                {dict.create.fieldInstructions}
              </label>
              <textarea
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder={dict.create.fieldInstructionsPlaceholder}
                className="w-full rounded-xl border border-border bg-bg p-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-xl border border-border bg-surface px-5 text-sm font-medium text-ink hover:bg-surface-muted transition-colors"
          >
            {dict.common.cancel}
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 items-center rounded-xl bg-accent px-6 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover disabled:opacity-50 transition-all cursor-pointer"
          >
            {submitting ? dict.create.submitting : dict.create.submit}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
