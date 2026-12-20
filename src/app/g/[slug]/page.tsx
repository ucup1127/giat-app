import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { serializeActivityDetail } from "@/lib/serializers";
import { ActivityDetailClient } from "@/components/ActivityDetailClient";

export const dynamic = "force-dynamic";

export default async function ActivityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const activity = await prisma.activity.findUnique({
    where: { slug },
    include: {
      host: { select: { name: true } },
      participants: { orderBy: { joinedAt: "asc" } },
      taskItems: { orderBy: { createdAt: "asc" } },
      expenses: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!activity) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <span className="font-mono text-xs font-bold tracking-widest text-accent">
          404
        </span>
        <h1 className="mt-2 font-display text-3xl font-bold text-ink">
          Kegiatan tidak ditemukan / Not Found
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Tautan mungkin salah atau kegiatan sudah dihapus.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center bg-ink px-5 text-xs font-semibold uppercase tracking-wider text-bg hover:bg-accent hover:text-white transition-colors"
        >
          ← Beranda / Home
        </Link>
      </div>
    );
  }

  return <ActivityDetailClient initialActivity={serializeActivityDetail(activity)} />;
}
