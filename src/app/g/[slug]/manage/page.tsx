import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeActivityDetail } from "@/lib/serializers";
import { ManageActivityClient } from "@/components/ManageActivityClient";

export const dynamic = "force-dynamic";

export default async function ManageActivityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [session, activity] = await Promise.all([
    getSession(),
    prisma.activity.findUnique({
      where: { slug },
      include: {
        host: { select: { name: true } },
        participants: { orderBy: { joinedAt: "asc" } },
        taskItems: { orderBy: { createdAt: "asc" } },
        expenses: { orderBy: { createdAt: "desc" } },
      },
    }),
  ]);

  if (!activity) {
    notFound();
  }

  const authorized = Boolean(
    session && (session.userId === activity.hostId || session.role === "ADMIN")
  );

  return (
    <ManageActivityClient
      initialActivity={serializeActivityDetail(activity)}
      authorized={authorized}
    />
  );
}
