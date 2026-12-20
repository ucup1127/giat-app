import React, { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  ProfileClient,
  type ChatRoomItem,
  type JoinedActivityItem,
} from "@/components/ProfileClient";
import type { ActivitySummaryDTO, SerializedUser } from "@/lib/types";

export const dynamic = "force-dynamic";

const summarySelect = {
  id: true,
  slug: true,
  hostId: true,
  title: true,
  category: true,
  description: true,
  location: true,
  eventDate: true,
  maxQuota: true,
  feePerPerson: true,
  status: true,
  createdAt: true,
  host: { select: { name: true } },
  participants: { select: { status: true, amountPaid: true } },
  expenses: { select: { amount: true } },
} as const;

export default async function ProfilePage() {
  const user = await getCurrentUser();

  let serializedUser: SerializedUser | null = null;
  let hostedActivities: ActivitySummaryDTO[] = [];
  const joinedActivities: JoinedActivityItem[] = [];
  let chatRooms: ChatRoomItem[] = [];

  if (user) {
    serializedUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      locale: user.locale,
      role: user.role,
      createdAt: user.createdAt.toISOString(),
    };

    const [hostedRows, participantRows] = await Promise.all([
      prisma.activity.findMany({
        where: { hostId: user.id },
        select: summarySelect,
        orderBy: { eventDate: "asc" },
      }),
      prisma.participant.findMany({
        where: { userId: user.id },
        select: {
          activityId: true,
          paymentStatus: true,
          status: true,
          activity: { select: summarySelect },
        },
        orderBy: { joinedAt: "desc" },
      }),
    ]);

    const toSummary = (row: (typeof hostedRows)[number]): ActivitySummaryDTO => {
      let confirmedCount = 0;
      let waitlistCount = 0;
      let totalCollected = 0;
      for (const p of row.participants) {
        if (p.status === "CONFIRMED") {
          confirmedCount += 1;
          totalCollected += p.amountPaid;
        } else if (p.status === "WAITLIST") {
          waitlistCount += 1;
        }
      }
      let totalExpenses = 0;
      for (const e of row.expenses) totalExpenses += e.amount;
      return {
        id: row.id,
        slug: row.slug,
        hostId: row.hostId,
        hostName: row.host.name,
        title: row.title,
        category: row.category,
        description: row.description,
        location: row.location,
        eventDate: row.eventDate.toISOString(),
        maxQuota: row.maxQuota,
        feePerPerson: row.feePerPerson,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        confirmedCount,
        waitlistCount,
        totalCollected,
        totalExpenses,
      };
    };

    hostedActivities = hostedRows.map(toSummary);

    const seenJoined = new Set<string>();
    for (const p of participantRows) {
      if (seenJoined.has(p.activityId)) continue;
      seenJoined.add(p.activityId);
      joinedActivities.push({
        ...toSummary(p.activity),
        myPaymentStatus: p.paymentStatus,
        myParticipantStatus: p.status,
      });
    }

    // Build unified chat room list (hosted + joined, deduplicated)
    const roomMap = new Map<string, ChatRoomItem>();
    for (const act of hostedActivities) {
      roomMap.set(act.id, {
        id: act.id,
        slug: act.slug,
        title: act.title,
        category: act.category,
        isHost: true,
        messageCount: 0,
        lastMessage: null,
        lastMessageAt: null,
        lastSender: null,
      });
    }
    for (const act of joinedActivities) {
      if (roomMap.has(act.id)) continue;
      if (act.myParticipantStatus === "CANCELLED") continue;
      roomMap.set(act.id, {
        id: act.id,
        slug: act.slug,
        title: act.title,
        category: act.category,
        isHost: act.hostId === user.id || user.role === "ADMIN",
        messageCount: 0,
        lastMessage: null,
        lastMessageAt: null,
        lastSender: null,
      });
    }

    const roomIds = Array.from(roomMap.keys());
    if (roomIds.length > 0) {
      try {
        const [counts, latestMessages] = await Promise.all([
          prisma.activityMessage.groupBy({
            by: ["activityId"],
            where: { activityId: { in: roomIds } },
            _count: { _all: true },
          }),
          prisma.activityMessage.findMany({
            where: { activityId: { in: roomIds } },
            orderBy: { createdAt: "desc" },
            distinct: ["activityId"],
            select: {
              activityId: true,
              content: true,
              senderName: true,
              createdAt: true,
            },
          }),
        ]);

        for (const c of counts) {
          const r = roomMap.get(c.activityId);
          if (r) r.messageCount = c._count._all;
        }
        for (const m of latestMessages) {
          const r = roomMap.get(m.activityId);
          if (r) {
            r.lastMessage = m.content;
            r.lastSender = m.senderName;
            r.lastMessageAt = m.createdAt.toISOString();
          }
        }
      } catch {
        // Gracefully degrade if ActivityMessage table is not pushed yet
      }
    }

    chatRooms = Array.from(roomMap.values()).sort((a, b) => {
      if (a.lastMessageAt && b.lastMessageAt) {
        return b.lastMessageAt.localeCompare(a.lastMessageAt);
      }
      if (a.lastMessageAt) return -1;
      if (b.lastMessageAt) return 1;
      return a.title.localeCompare(b.title);
    });
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-ink-muted">
          Loading...
        </div>
      }
    >
      <ProfileClient
        initialUser={serializedUser}
        hostedActivities={hostedActivities}
        joinedActivities={joinedActivities}
        chatRooms={chatRooms}
      />
    </Suspense>
  );
}
