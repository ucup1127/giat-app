import React from "react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminClient, type AdminData } from "@/components/AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();

  let isAdmin = false;
  if (session) {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { role: true },
    });
    isAdmin = dbUser?.role === "ADMIN";
  }

  if (!isAdmin || !session) {
    return (
      <AdminClient
        authorized={false}
        currentUserId={session?.userId ?? null}
        data={null}
      />
    );
  }

  const [usersRaw, activitiesRaw] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        locale: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            hostedActivities: true,
            participations: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.activity.findMany({
      select: {
        id: true,
        slug: true,
        title: true,
        category: true,
        status: true,
        maxQuota: true,
        feePerPerson: true,
        eventDate: true,
        createdAt: true,
        host: { select: { name: true, email: true } },
        participants: { select: { status: true, amountPaid: true } },
        expenses: { select: { amount: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  let messagesRaw: Array<{
    id: string;
    senderName: string;
    isHost: boolean;
    content: string;
    createdAt: Date;
    activity: { slug: string; title: string };
  }> = [];

  try {
    messagesRaw = await prisma.activityMessage.findMany({
      take: 60,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        senderName: true,
        isHost: true,
        content: true,
        createdAt: true,
        activity: { select: { slug: true, title: true } },
      },
    });
  } catch {
    // Gracefully handle missing ActivityMessage table before db:push
  }

  let totalParticipants = 0;
  let totalConfirmed = 0;
  let totalCollected = 0;
  let totalExpenses = 0;

  const activities = activitiesRaw.map((a) => {
    let confirmedCount = 0;
    let waitlistCount = 0;
    let collected = 0;
    for (const p of a.participants) {
      totalParticipants += 1;
      if (p.status === "CONFIRMED") {
        confirmedCount += 1;
        totalConfirmed += 1;
        collected += p.amountPaid;
        totalCollected += p.amountPaid;
      } else if (p.status === "WAITLIST") {
        waitlistCount += 1;
      }
    }
    let spent = 0;
    for (const e of a.expenses) {
      spent += e.amount;
      totalExpenses += e.amount;
    }

    return {
      id: a.id,
      slug: a.slug,
      title: a.title,
      category: a.category,
      status: a.status,
      maxQuota: a.maxQuota,
      feePerPerson: a.feePerPerson,
      eventDate: a.eventDate.toISOString(),
      createdAt: a.createdAt.toISOString(),
      hostName: a.host.name,
      hostEmail: a.host.email,
      confirmedCount,
      waitlistCount,
      collected,
      spent,
    };
  });

  const data: AdminData = {
    stats: {
      totalUsers: usersRaw.length,
      adminCount: usersRaw.filter((u) => u.role === "ADMIN").length,
      totalActivities: activitiesRaw.length,
      openActivities: activitiesRaw.filter((a) => a.status === "OPEN").length,
      totalParticipants,
      totalConfirmed,
      totalCollected,
      totalExpenses,
      totalMessages: messagesRaw.length,
    },
    system: {
      nodeEnv: process.env.NODE_ENV || "development",
      dbConnected: true,
      authSecretConfigured:
        Boolean(process.env.AUTH_SECRET) &&
        (process.env.AUTH_SECRET?.length ?? 0) >= 32,
      mfaEnabled:
        process.env.ADMIN_MFA_REQUIRED === "true" &&
        Boolean(process.env.ADMIN_TOTP_SECRET),
      webhookSecretConfigured: Boolean(process.env.WEBHOOK_SECRET),
      sourceMapsDisabled: true,
      bcryptCost: 12,
    },
    users: usersRaw.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      locale: u.locale,
      role: u.role,
      hostedCount: u._count.hostedActivities,
      joinedCount: u._count.participations,
      createdAt: u.createdAt.toISOString(),
    })),
    activities,
    messages: messagesRaw.map((m) => ({
      id: m.id,
      senderName: m.senderName,
      isHost: m.isHost,
      content: m.content,
      createdAt: m.createdAt.toISOString(),
      activitySlug: m.activity.slug,
      activityTitle: m.activity.title,
    })),
  };

  return (
    <AdminClient authorized currentUserId={session.userId} data={data} />
  );
}
