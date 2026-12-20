import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { serializeActivityDetail } from "@/lib/serializers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const createTaskSchema = z.object({
  title: z.string().trim().min(2).max(160),
  assigneeName: z.string().trim().max(80).nullable().optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`tasks:${ip}`, 15, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "TOO_MANY_REQUESTS" },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const { slug } = await params;
    const activity = await prisma.activity.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!activity) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    await prisma.taskItem.create({
      data: {
        activityId: activity.id,
        title: parsed.data.title,
        assigneeName: parsed.data.assigneeName || null,
        isCompleted: false,
      },
    });

    const updated = await prisma.activity.findUniqueOrThrow({
      where: { id: activity.id },
      include: {
        host: { select: { name: true } },
        participants: { orderBy: { joinedAt: "asc" } },
        taskItems: { orderBy: { createdAt: "asc" } },
        expenses: { orderBy: { createdAt: "desc" } },
      },
    });

    return NextResponse.json(
      { activity: serializeActivityDetail(updated) },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/activities/[slug]/tasks error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
