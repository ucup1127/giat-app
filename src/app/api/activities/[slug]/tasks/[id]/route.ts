import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeActivityDetail } from "@/lib/serializers";

const patchTaskSchema = z.object({
  assigneeName: z.string().trim().max(80).nullable().optional(),
  isCompleted: z.boolean().optional(),
  title: z.string().trim().min(2).max(160).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await params;
    const activity = await prisma.activity.findUnique({
      where: { slug },
      select: { id: true, hostId: true },
    });
    if (!activity) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = patchTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Prevent IDOR: only host/admin may rename an existing task title
    if (parsed.data.title !== undefined) {
      const session = await getSession();
      if (!session || (session.userId !== activity.hostId && session.role !== "ADMIN")) {
        return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
      }
    }

    const existing = await prisma.taskItem.findFirst({
      where: { id, activityId: activity.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    await prisma.taskItem.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.assigneeName !== undefined
          ? { assigneeName: parsed.data.assigneeName || null }
          : {}),
        ...(parsed.data.isCompleted !== undefined
          ? { isCompleted: parsed.data.isCompleted }
          : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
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

    return NextResponse.json({ activity: serializeActivityDetail(updated) });
  } catch (err) {
    console.error("PATCH /api/activities/[slug]/tasks/[id] error:", err);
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
      select: { id: true, hostId: true },
    });
    if (!activity) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    if (activity.hostId !== session.userId && session.role !== "ADMIN") {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    await prisma.taskItem.deleteMany({
      where: { id, activityId: activity.id },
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

    return NextResponse.json({ activity: serializeActivityDetail(updated) });
  } catch (err) {
    console.error("DELETE /api/activities/[slug]/tasks/[id] error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
