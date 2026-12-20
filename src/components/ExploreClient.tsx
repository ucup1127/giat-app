"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Layers,
  MapPin,
  Plus,
  Search,
  Share2,
  Smartphone,
  X,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { ActivityCard } from "./ActivityCard";
import { TemplateCardDeck } from "./TemplateCardDeck";
import { CommunityIllustration } from "./CommunityIllustration";
import { activityMatchesRegion, cn, extractRegions } from "@/lib/utils";
import type { ActivitySummaryDTO } from "@/lib/types";
import type { CategoryKey } from "@/lib/i18n/types";

const FILTER_CATEGORIES: Array<"ALL" | CategoryKey> = [
  "ALL",
  "TRIP",
  "SPORTS",
  "TOURING",
  "CREATIVE",
  "MEETUP",
  "OTHER",
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function ExploreClient({
  activities,
  mode = "home",
}: {
  activities: ActivitySummaryDTO[];
  mode?: "home" | "explore";
}) {
  const { dict } = useLocale();
  const [selectedCategory, setSelectedCategory] = useState<"ALL" | CategoryKey>(
    "ALL"
  );
  const [selectedLocation, setSelectedLocation] = useState<string>("ALL");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (mode !== "explore" || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const locParam = params.get("location");
    if (locParam) setSelectedLocation(locParam);
  }, [mode]);

  const availableRegions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const act of activities) {
      const regions = extractRegions(act.location);
      for (const r of regions) {
        counts.set(r, (counts.get(r) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [activities]);

  const totalConfirmed = useMemo(
    () => activities.reduce((acc, a) => acc + a.confirmedCount, 0),
    [activities]
  );

  const featuredActivities = useMemo(
    () => activities.slice(0, 3),
    [activities]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activities.filter((a) => {
      const catMatch =
        selectedCategory === "ALL" || a.category === selectedCategory;
      if (!catMatch) return false;
      const locMatch = activityMatchesRegion(a.location, selectedLocation);
      if (!locMatch) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.hostName.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
      );
    });
  }, [activities, selectedCategory, selectedLocation, query]);

  const hasActiveFilters =
    selectedCategory !== "ALL" ||
    selectedLocation !== "ALL" ||
    query.trim().length > 0;

  const resetFilters = () => {
    setSelectedCategory("ALL");
    setSelectedLocation("ALL");
    setQuery("");
  };

  /* =========================================================
     MODE: HOME — COMPANY PROFILE & LANDING PAGE
     ========================================================= */
  if (mode === "home") {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Hero — Company Profile Header */}
        <section className="py-16 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, ease: EASE }}
              className="text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-6xl"
            >
              {dict.home.headline}{" "}
              <span className="text-accent">{dict.home.headlineAccent}</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.14, ease: EASE }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg"
            >
              {dict.home.subtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2, ease: EASE }}
              className="mt-8 flex flex-wrap items-center justify-center gap-3"
            >
              <Link
                href="/create"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-white shadow-sm transition-all hover:bg-accent-hover hover:-translate-y-0.5 hover:shadow-md"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                <span>{dict.home.ctaCreate}</span>
              </Link>
              <Link
                href="/explore"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-6 text-sm font-semibold text-ink shadow-sm transition-all hover:bg-surface-muted hover:-translate-y-0.5"
              >
                <span>{dict.home.viewAllActivities}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            {/* Trust Metrics Strip */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.26, ease: EASE }}
              className="mx-auto mt-14 grid max-w-xl grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-surface py-5 shadow-sm"
            >
              <div className="px-3">
                <span className="block font-mono text-2xl font-bold tabular-nums text-ink sm:text-3xl">
                  {activities.length}
                </span>
                <span className="mt-0.5 block text-[11px] text-ink-muted sm:text-xs">
                  {dict.home.statActivities}
                </span>
              </div>
              <div className="px-3">
                <span className="block font-mono text-2xl font-bold tabular-nums text-ink sm:text-3xl">
                  {totalConfirmed}
                </span>
                <span className="mt-0.5 block text-[11px] text-ink-muted sm:text-xs">
                  {dict.home.statParticipants}
                </span>
              </div>
              <div className="px-3">
                <span className="block font-mono text-2xl font-bold tabular-nums text-accent sm:text-3xl">
                  100%
                </span>
                <span className="mt-0.5 block text-[11px] text-ink-muted sm:text-xs">
                  {dict.home.statTransparent}
                </span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Company Profile — About GIAT */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.45, ease: EASE }}
          className="border-t border-border py-16"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <span className="text-xs font-semibold uppercase tracking-widest text-accent">
                {dict.home.aboutLabel}
              </span>
              <h2 className="mt-3 text-2xl font-bold leading-snug tracking-tight text-ink sm:text-3xl">
                {dict.home.aboutTitle}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                {dict.home.aboutDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:col-span-7">
              {dict.home.aboutHighlights.map((item, idx) => {
                const Icon =
                  idx === 0 ? Smartphone : idx === 1 ? Layers : Share2;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-ink sm:text-base">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>

        {/* Featured Open Activities (Top 3 Preview Only) */}
        <section className="border-t border-border py-16">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.45, ease: EASE }}
            className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
          >
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {dict.home.featuredTitle}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {dict.home.featuredSubtitle}
              </p>
            </div>

            <Link
              href="/explore"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-ink shadow-sm transition-colors hover:bg-surface-muted self-start sm:self-auto"
            >
              <span>
                {dict.home.viewAllActivities} ({activities.length})
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </motion.div>

          {featuredActivities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-12 text-center">
              <p className="text-base font-semibold text-ink">
                {dict.home.emptyTitle}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {dict.home.emptySubtitle}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredActivities.map((activity, idx) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  index={idx}
                />
              ))}
            </div>
          )}
        </section>

        {/* Format Populer — Interactive Swipeable Card Deck */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.45, ease: EASE }}
          className="border-t border-border py-16 overflow-x-clip"
        >
          <TemplateCardDeck />
        </motion.section>

        {/* How It Works */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.45, ease: EASE }}
          className="border-t border-border py-16"
        >
          <div className="mb-8 max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {dict.home.howTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {dict.home.howSteps.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-border bg-surface p-6 shadow-sm"
              >
                <span className="font-mono text-xs font-semibold text-accent">
                  {step.num}
                </span>
                <h3 className="mt-3 text-base font-bold text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Closing Company Profile CTA Band with Monoline Character Trio */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.45, ease: EASE }}
          className="py-6"
        >
          <div className="relative overflow-hidden rounded-3xl bg-slate-900 text-white shadow-sm dark:border dark:border-zinc-800 dark:bg-zinc-900">
            {/* Soft warm ambient glow behind characters */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 right-6 h-72 w-72 rounded-full bg-orange-500/20 blur-3xl"
            />

            <div className="relative grid grid-cols-1 items-end gap-8 px-6 pt-12 md:grid-cols-12 md:gap-4 md:px-12 md:pt-14">
              {/* Left Copy & Buttons */}
              <div className="pb-2 text-center md:col-span-7 md:pb-14 md:text-left">
                <h2 className="text-2xl font-bold leading-tight tracking-tight sm:text-4xl">
                  {dict.home.ctaBandTitle}
                </h2>
                <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base mx-auto md:mx-0">
                  {dict.home.ctaBandSubtitle}
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                  <Link
                    href="/create"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-white transition-all hover:bg-accent-hover hover:-translate-y-0.5"
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                    <span>{dict.home.ctaCreate}</span>
                  </Link>
                  <Link
                    href="/explore"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  >
                    <span>{dict.home.viewAllActivities}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Right Monoline Community Illustration anchored to bottom */}
              <div className="flex justify-center md:col-span-5 md:justify-end">
                <CommunityIllustration className="w-[290px] sm:w-[340px] md:w-full md:max-w-[390px] h-auto block" />
              </div>
            </div>
          </div>
        </motion.section>
      </div>
    );
  }

  /* =========================================================
     MODE: EXPLORE — DEDICATED FULL ACTIVITIES DIRECTORY
     ========================================================= */
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
      >
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-0.5 text-xs font-medium text-ink-muted">
            <span className="font-mono font-semibold text-ink tabular-nums">
              {activities.length}
            </span>
            <span>{dict.home.statActivities}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {dict.home.exploreCatalogTitle}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted sm:text-base">
            {dict.home.exploreCatalogSubtitle}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          {/* Region / Location Filter Dropdown */}
          <div className="relative w-full sm:w-52">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-accent" />
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              aria-label={dict.home.filterLocationLabel}
              className="h-10 w-full appearance-none rounded-xl border border-border bg-surface pl-10 pr-9 text-sm font-medium text-ink shadow-sm transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 cursor-pointer"
            >
              <option value="ALL">{dict.home.allLocations}</option>
              {availableRegions.map((reg) => (
                <option key={reg.name} value={reg.name}>
                  {reg.name} ({reg.count})
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.common.searchPlaceholder}
              className="h-10 w-full rounded-xl border border-border bg-surface pl-10 pr-3.5 text-sm text-ink shadow-sm placeholder:text-ink-muted transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
            />
          </div>
        </div>
      </motion.div>

      {/* Smooth Sliding Category Filter Pills + Active Reset */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
          {FILTER_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "relative h-9 shrink-0 rounded-full px-4 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "text-white"
                    : "text-ink-muted hover:text-ink hover:bg-surface-muted"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="cat-pill-explore"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-slate-900 dark:bg-accent shadow-sm"
                  />
                )}
                {cat === "ALL" ? dict.common.all : dict.categories[cat]}
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors self-start sm:self-auto cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>{dict.home.resetFilters}</span>
          </button>
        )}
      </div>

      {/* Full Directory Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-12 text-center">
          <p className="text-base font-semibold text-ink">
            {activities.length === 0
              ? dict.home.emptyTitle
              : dict.common.noResults}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            {dict.home.emptySubtitle}
          </p>
          <Link
            href="/create"
            className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-xs font-semibold text-white hover:bg-accent-hover transition-colors"
          >
            <Plus className="h-4 w-4" />
            {dict.home.ctaCreate}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((activity, idx) => (
            <ActivityCard key={activity.id} activity={activity} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
