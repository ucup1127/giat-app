import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeActivityDetail } from "@/lib/serializers";

const patchParticipantSchema = z.object({
  status: z.enum(["CONFIRMED", "WAITLIST", "CANCELLED"]).optional(),
  paymentStatus: z.enum(["UNPAID", "DP", "PAID"]).optional(),
  amountPaid: z.number().int().min(0).max(100_000_000).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    const { slug, id } = await params;

    const activity = await prisma.activity.findUnique({
      where: { slug },
      select: { id: true, hostId: true, maxQuota: true, status: true },
    });
    if (!activity) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    if (activity.hostId !== session.userId && session.role !== "ADMIN") {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = patchParticipantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const target = await tx.participant.findFirst({
        where: { id, activityId: activity.id },
      });
      if (!target) return null;

      await tx.participant.update({
        where: { id: target.id },
        data: parsed.data,
      });

      // Keep OPEN / FULL in sync unless host explicitly closed/completed
      if (activity.status === "OPEN" || activity.status === "FULL") {
        const confirmedCount = await tx.participant.count({
          where: { activityId: activity.id, status: "CONFIRMED" },
        });
        const nextStatus =
          confirmedCount >= activity.maxQuota ? "FULL" : "OPEN";
        if (nextStatus !== activity.status) {
          await tx.activity.update({
            where: { id: activity.id },
            data: { status: nextStatus },
          });
        }
      }

      return tx.activity.findUniqueOrThrow({
        where: { id: activity.id },
        include: {
          host: { select: { name: true } },
          participants: { orderBy: { joinedAt: "asc" } },
          taskItems: { orderBy: { createdAt: "asc" } },
          expenses: { orderBy: { createdAt: "desc" } },
        },
      });
    });

    if (!updated) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({ activity: serializeActivityDetail(updated) });
  } catch (err) {
    console.error("PATCH /api/activities/[slug]/participants/[id] error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    const { slug, id } = await params;

    const activity = await prisma.activity.findUnique({
      where: { slug },
      select: { id: true, hostId: true, maxQuota: true, status: true },
    });
    if (!activity) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    if (activity.hostId !== session.userId && session.role !== "ADMIN") {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.participant.deleteMany({
        where: { id, activityId: activity.id },
      });

      if (activity.status === "OPEN" || activity.status === "FULL") {
        const confirmedCount = await tx.participant.count({
          where: { activityId: activity.id, status: "CONFIRMED" },
        });
        await tx.activity.update({
          where: { id: activity.id },
          data: {
            status: confirmedCount >= activity.maxQuota ? "FULL" : "OPEN",
          },
        });
      }

      return tx.activity.findUniqueOrThrow({
        where: { id: activity.id },
        include: {
          host: { select: { name: true } },
          participants: { orderBy: { joinedAt: "asc" } },
          taskItems: { orderBy: { createdAt: "asc" } },
          expenses: { orderBy: { createdAt: "desc" } },
        },
      });
    });

    return NextResponse.json({ activity: serializeActivityDetail(updated) });
  } catch (err) {
    console.error("DELETE /api/activities/[slug]/participants/[id] error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
