"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Clapperboard,
  Compass,
  Trophy,
} from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { CoverVisual } from "./CoverVisual";
import { cn } from "@/lib/utils";
import type { CategoryKey } from "@/lib/i18n/types";

interface TemplateDeckItem {
  key: CategoryKey;
  title: string;
  desc: string;
  meta: string;
  icon: React.ReactNode;
}

function DraggableTopCard({
  item,
  ctaLabel,
  onSwipe,
}: {
  item: TemplateDeckItem;
  ctaLabel: string;
  onSwipe: (dir: 1 | -1) => void;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-14, 14]);
  const opacity = useTransform(x, [-280, -140, 0, 140, 280], [0.4, 0.9, 1, 0.9, 0.4]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const threshold = 80;
    const velocityThreshold = 450;
    if (info.offset.x > threshold || info.velocity.x > velocityThreshold) {
      onSwipe(-1);
    } else if (info.offset.x < -threshold || info.velocity.x < -velocityThreshold) {
      onSwipe(1);
    }
  };

  return (
    <motion.div
      style={{ x, rotate, opacity }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragEnd={handleDragEnd}
      initial={{ scale: 0.92, y: 20, opacity: 0 }}
      animate={{ scale: 1, y: 0, x: 0, rotate: 0, opacity: 1 }}
      exit={{ x: -280, rotate: -14, opacity: 0, scale: 0.92 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      whileDrag={{ cursor: "grabbing", scale: 1.02 }}
      className="absolute inset-0 z-30 flex cursor-grab flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl shadow-slate-300/40 dark:shadow-black/50 touch-pan-y select-none"
    >
      {/* Atmospheric 16:9 Cover */}
      <div className="relative h-44 w-full shrink-0 overflow-hidden">
        <CoverVisual category={item.key} />
        <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-white/85 dark:bg-zinc-950/75 px-3 py-1 text-xs font-semibold text-slate-900 dark:text-slate-100 backdrop-blur-md shadow-sm">
          <span className="text-accent">{item.icon}</span>
          <span>{item.key}</span>
        </div>
        <div className="absolute bottom-3 right-4 rounded-full bg-black/40 px-2.5 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-md">
          {item.meta}
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <h3 className="text-2xl font-bold tracking-tight text-ink">
            {item.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {item.desc}
          </p>
        </div>

        <div className="pt-5">
          <Link
            href={`/create?template=${item.key}`}
            draggable={false}
            onPointerDown={(e) => e.stopPropagation()}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-accent dark:bg-white dark:text-slate-900 dark:hover:bg-accent dark:hover:text-white"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

export function TemplateCardDeck() {
  const { locale, dict } = useLocale();
  const [activeIndex, setActiveIndex] = useState(0);

  const items: TemplateDeckItem[] = [
    {
      key: "TRIP",
      title: dict.home.templateItems.trip.title,
      desc: dict.home.templateItems.trip.desc,
      meta: locale === "id" ? "± 15 peserta" : "~15 spots",
      icon: <Compass className="h-3.5 w-3.5" />,
    },
    {
      key: "TOURING",
      title: dict.home.templateItems.touring.title,
      desc: dict.home.templateItems.touring.desc,
      meta: locale === "id" ? "± 16 rider" : "~16 riders",
      icon: <Bike className="h-3.5 w-3.5" />,
    },
    {
      key: "SPORTS",
      title: dict.home.templateItems.sports.title,
      desc: dict.home.templateItems.sports.desc,
      meta: locale === "id" ? "± 12 pemain" : "~12 players",
      icon: <Trophy className="h-3.5 w-3.5" />,
    },
    {
      key: "CREATIVE",
      title: dict.home.templateItems.creative.title,
      desc: dict.home.templateItems.creative.desc,
      meta: locale === "id" ? "± 10 kru" : "~10 crew",
      icon: <Clapperboard className="h-3.5 w-3.5" />,
    },
  ];

  const total = items.length;
  const shift = (delta: 1 | -1) => {
    setActiveIndex((prev) => (prev + delta + total) % total);
  };

  const ordered = Array.from({ length: total }, (_, offset) => ({
    item: items[(activeIndex + offset) % total],
    offset,
  }));

  const current = items[activeIndex];
  const ctaLabel =
    locale === "id" ? "Gunakan template ini" : "Use this template";
  const hintLabel =
    locale === "id"
      ? "Geser kartu ke kiri atau kanan"
      : "Swipe card left or right";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center lg:gap-10">
      {/* Left: Heading, Quick Selector & Controls */}
      <div className="lg:col-span-5 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {dict.home.templatesTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            {dict.home.templatesSubtitle}
          </p>
        </div>

        {/* Interactive Format Index Pills (Desktop only) */}
        <div className="hidden lg:flex flex-wrap gap-2">
          {items.map((it, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={it.key}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-all cursor-pointer",
                  isActive
                    ? "border-slate-900 bg-slate-900 text-white shadow-sm dark:border-accent dark:bg-accent"
                    : "border-border bg-surface text-ink-muted hover:text-ink hover:border-border-strong"
                )}
              >
                {it.icon}
                <span>{it.title}</span>
              </button>
            );
          })}
        </div>

        {/* Arrow Navigation & Counter (Desktop only) */}
        <div className="hidden lg:flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label={locale === "id" ? "Kartu sebelumnya" : "Previous card"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-ink shadow-sm transition-colors hover:bg-surface-muted cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label={locale === "id" ? "Kartu berikutnya" : "Next card"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-ink shadow-sm transition-colors hover:bg-surface-muted cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="ml-2 flex items-center gap-1.5">
            {items.map((it, idx) => (
              <button
                key={it.key}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={it.title}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                  idx === activeIndex
                    ? "w-6 bg-accent"
                    : "w-1.5 bg-border-strong hover:bg-ink-muted"
                )}
              />
            ))}
          </div>

          <span className="ml-auto font-mono text-xs text-ink-muted tabular-nums">
            {String(activeIndex + 1).padStart(2, "0")} /{" "}
            {String(total).padStart(2, "0")}
          </span>
        </div>

        <p className="hidden lg:block text-xs text-ink-muted">{hintLabel}</p>
      </div>

      {/* Right: Interactive Layered Swipeable Card Stack */}
      <div className="lg:col-span-7 flex flex-col items-center lg:items-end">
        <div className="relative h-[375px] w-full max-w-[360px] sm:max-w-[380px] pr-2 pb-4">
          {/* Background stacked cards (peeking behind active card) */}
          {ordered
            .slice(1)
            .reverse()
            .map(({ item, offset }) => {
              const scale = offset === 1 ? 0.94 : offset === 2 ? 0.88 : 0.83;
              const translateY = offset === 1 ? 14 : offset === 2 ? 26 : 36;
              const translateX = offset === 1 ? 18 : offset === 2 ? 32 : 42;
              const rotate = offset === 1 ? 3 : offset === 2 ? 6 : 8;
              const opacity = offset === 1 ? 0.9 : offset === 2 ? 0.65 : 0.35;

              return (
                <motion.div
                  key={`bg-${item.key}`}
                  animate={{
                    scale,
                    y: translateY,
                    x: translateX,
                    rotate,
                    opacity,
                  }}
                  transition={{ type: "spring", stiffness: 280, damping: 26 }}
                  onClick={() => shift(1)}
                  className="absolute inset-0 cursor-pointer overflow-hidden rounded-3xl border border-border bg-surface shadow-lg"
                  style={{ zIndex: 20 - offset }}
                >
                  <div className="h-44 w-full overflow-hidden">
                    <CoverVisual category={item.key} />
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-ink">{item.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">
                      {item.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}

          {/* Active draggable front card */}
          <AnimatePresence mode="popLayout" initial={false}>
            <DraggableTopCard
              key={current.key}
              item={current}
              ctaLabel={ctaLabel}
              onSwipe={shift}
            />
          </AnimatePresence>
        </div>

        {/* Pagination Dots Underneath Card (Mobile only) */}
        <div className="mt-8 flex items-center justify-center gap-2 lg:hidden">
          {items.map((it, idx) => (
            <button
              key={it.key}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={it.title}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                idx === activeIndex
                  ? "w-6 bg-accent"
                  : "w-1.5 bg-border-strong hover:bg-ink-muted"
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
