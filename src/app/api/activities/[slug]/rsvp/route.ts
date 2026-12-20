import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeActivityDetail } from "@/lib/serializers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAppError } from "@/lib/logger";

const rsvpSchema = z.object({
  name: z.string().trim().min(2).max(80),
  contact: z.string().trim().min(5).max(120),
  taskId: z.string().trim().optional().nullable(),
  customTask: z.string().trim().max(120).optional().nullable(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`rsvp:${ip}`, 15, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "TOO_MANY_REQUESTS" },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const { slug } = await params;
    const body = await req.json();
    const parsed = rsvpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const session = await getSession();

    const result = await prisma.$transaction(async (tx) => {
      const activity = await tx.activity.findUnique({
        where: { slug },
        include: {
          participants: { select: { status: true } },
        },
      });

      if (!activity) return { error: "NOT_FOUND" as const };
      if (activity.status === "CLOSED" || activity.status === "COMPLETED") {
        return { error: "ACTIVITY_CLOSED" as const };
      }

      const confirmedCount = activity.participants.filter(
        (p) => p.status === "CONFIRMED"
      ).length;

      const isWaitlist = confirmedCount >= activity.maxQuota;
      const status = isWaitlist ? "WAITLIST" : "CONFIRMED";

      let assignedTaskLabel: string | null = null;

      // Optionally claim an existing unassigned TaskItem right from the Ticket popup
      if (parsed.data.taskId) {
        const task = await tx.taskItem.findFirst({
          where: { id: parsed.data.taskId, activityId: activity.id },
        });
        if (task && !task.assigneeName) {
          await tx.taskItem.update({
            where: { id: task.id },
            data: { assigneeName: parsed.data.name, isCompleted: false },
          });
          assignedTaskLabel = task.title;
        }
      } else if (parsed.data.customTask && parsed.data.customTask.length >= 2) {
        assignedTaskLabel = parsed.data.customTask;
      }

      const participant = await tx.participant.create({
        data: {
          activityId: activity.id,
          userId: session?.userId ?? null,
          name: parsed.data.name,
          contact: parsed.data.contact,
          status,
          paymentStatus: activity.feePerPerson === 0 ? "PAID" : "UNPAID",
          amountPaid: 0,
          assignedTask: assignedTaskLabel,
        },
      });

      const nextConfirmedCount = isWaitlist ? confirmedCount : confirmedCount + 1;
      if (nextConfirmedCount >= activity.maxQuota && activity.status === "OPEN") {
        await tx.activity.update({
          where: { id: activity.id },
          data: { status: "FULL" },
        });
      }

      const updated = await tx.activity.findUniqueOrThrow({
        where: { id: activity.id },
        include: {
          host: { select: { name: true } },
          participants: { orderBy: { joinedAt: "asc" } },
          taskItems: { orderBy: { createdAt: "asc" } },
          expenses: { orderBy: { createdAt: "desc" } },
        },
      });

      return {
        participantStatus: participant.status,
        activity: serializeActivityDetail(updated),
      };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.error === "NOT_FOUND" ? 404 : 400 }
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    logAppError("POST /api/activities/[slug]/rsvp", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
