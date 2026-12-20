import { prisma } from "./prisma";
import type { ActivitySummaryDTO } from "./types";

/**
 * Shared lean query for activity summaries.
 * Explicitly selects only required fields so large `paymentInfoJson` (e.g. base64 QRIS)
 * is NEVER fetched on list pages (`/` and `/explore`).
 */
export async function getActivitySummaries(): Promise<ActivitySummaryDTO[]> {
  const rows = await prisma.activity.findMany({
    select: {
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
    },
    orderBy: [{ eventDate: "asc" }, { createdAt: "desc" }],
  });

  return rows.map((activity) => {
    let confirmedCount = 0;
    let waitlistCount = 0;
    let totalCollected = 0;

    for (const p of activity.participants) {
      if (p.status === "CONFIRMED") {
        confirmedCount += 1;
        totalCollected += p.amountPaid;
      } else if (p.status === "WAITLIST") {
        waitlistCount += 1;
      }
    }

    let totalExpenses = 0;
    for (const e of activity.expenses) {
      totalExpenses += e.amount;
    }

    return {
      id: activity.id,
      slug: activity.slug,
      hostId: activity.hostId,
      hostName: activity.host.name,
      title: activity.title,
      category: activity.category,
      description: activity.description,
      location: activity.location,
      eventDate: activity.eventDate.toISOString(),
      maxQuota: activity.maxQuota,
      feePerPerson: activity.feePerPerson,
      status: activity.status,
      createdAt: activity.createdAt.toISOString(),
      confirmedCount,
      waitlistCount,
      totalCollected,
      totalExpenses,
    };
  });
}
