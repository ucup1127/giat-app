import React from "react";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="animate-pulse space-y-6">
        <div className="h-8 w-56 rounded-xl bg-surface-muted" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-surface-muted" />
        <div className="grid grid-cols-1 gap-6 pt-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <div className="aspect-[16/10] w-full bg-surface-muted" />
              <div className="space-y-3 p-5">
                <div className="h-3 w-20 rounded bg-surface-muted" />
                <div className="h-5 w-3/4 rounded bg-surface-muted" />
                <div className="h-3.5 w-full rounded bg-surface-muted" />
                <div className="h-1.5 w-full rounded-full bg-surface-muted mt-4" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
