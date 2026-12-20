"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Calendar, MapPin } from "lucide-react";
import { useLocale } from "@/lib/i18n/context";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { ActivityStatusBadge } from "./StatusBadge";
import { CoverVisual } from "./CoverVisual";
import type { ActivitySummaryDTO } from "@/lib/types";

function ActivityCardInner({
  activity,
  index = 0,
}: {
  activity: ActivitySummaryDTO;
  index?: number;
}) {
  const { locale, dict } = useLocale();
  const ratio =
    activity.maxQuota > 0
      ? Math.min(100, Math.round((activity.confirmedCount / activity.maxQuota) * 100))
      : 0;
  const spotsLeft = Math.max(0, activity.maxQuota - activity.confirmedCount);
  const isFull = activity.confirmedCount >= activity.maxQuota;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.45,
        delay: Math.min(index * 0.06, 0.3),
        ease: [0.22, 1, 0.36, 1],
      }}
      className="h-full"
    >
      <Link
        href={`/g/${activity.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/90 bg-surface shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60 dark:hover:shadow-black/40"
      >
        {/* 16:10 Cover with Subtle Zoom */}
        <div className="relative aspect-[16/10] w-full overflow-hidden">
          <CoverVisual
            category={activity.category}
            className="transition-transform duration-500 ease-out group-hover:scale-105"
          />

          {/* Frosted Glass Status Badge */}
          <div className="absolute left-3 top-3">
            <ActivityStatusBadge
              status={activity.status}
              label={dict.activityStatus[activity.status]}
              spotsLeft={spotsLeft}
              frosted
            />
          </div>

          {/* Subtle Price Pill Top-Right */}
          <div className="absolute right-3 top-3">
            <span className="inline-flex items-center rounded-full bg-black/45 px-2.5 py-1 font-mono text-[11px] font-semibold text-white backdrop-blur-md tabular-nums">
              {activity.feePerPerson === 0
                ? dict.common.free
                : formatCurrency(activity.feePerPerson, locale)}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col p-5">
          <span className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
            {dict.categories[activity.category]}
          </span>

          <h3 className="line-clamp-2 text-lg font-bold leading-snug text-ink transition-colors group-hover:text-accent">
            {activity.title}
          </h3>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-muted">
            {activity.description}
          </p>

          {/* Footer Meta */}
          <div className="mt-auto pt-5">
            <div className="space-y-1.5 border-t border-border/70 pt-4 text-xs text-ink-muted">
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <span className="truncate">{formatDate(activity.eventDate, locale)}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <span className="truncate">{activity.location}</span>
              </div>
            </div>

            {/* Slim Quota Progress Bar */}
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-mono font-medium tabular-nums text-ink">
                  {activity.confirmedCount}/{activity.maxQuota}{" "}
                  <span className="font-sans font-normal text-ink-muted">
                    {dict.common.participantsCount}
                  </span>
                </span>
                {activity.waitlistCount > 0 ? (
                  <span className="text-[11px] font-medium text-warn">
                    +{activity.waitlistCount} waitlist
                  </span>
                ) : (
                  <span className="text-[11px] text-ink-muted">
                    {isFull ? dict.activityStatus.FULL : `${spotsLeft} ${dict.detail.spotsLeft}`}
                  </span>
                )}
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    isFull ? "bg-warn" : "bg-accent"
                  )}
                  style={{ width: `${ratio}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export const ActivityCard = React.memo(ActivityCardInner);
