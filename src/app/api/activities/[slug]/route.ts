import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeActivityDetail } from "@/lib/serializers";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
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
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({ activity: serializeActivityDetail(activity) });
  } catch (err) {
    console.error("GET /api/activities/[slug] error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

const patchSchema = z.object({
  status: z.enum(["OPEN", "FULL", "CLOSED", "COMPLETED"]).optional(),
  title: z.string().trim().min(4).max(120).optional(),
  maxQuota: z.number().int().min(1).max(500).optional(),
  feePerPerson: z.number().int().min(0).max(100_000_000).optional(),
  location: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    const { slug } = await params;
    const existing = await prisma.activity.findUnique({
      where: { slug },
      select: { id: true, hostId: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    if (existing.hostId !== session.userId && session.role !== "ADMIN") {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.activity.update({
      where: { id: existing.id },
      data: parsed.data,
      include: {
        host: { select: { name: true } },
        participants: { orderBy: { joinedAt: "asc" } },
        taskItems: { orderBy: { createdAt: "asc" } },
        expenses: { orderBy: { createdAt: "desc" } },
      },
    });

    return NextResponse.json({ activity: serializeActivityDetail(updated) });
  } catch (err) {
    console.error("PATCH /api/activities/[slug] error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    const { slug } = await params;
    const existing = await prisma.activity.findUnique({
      where: { slug },
      select: { id: true, hostId: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    if (existing.hostId !== session.userId && session.role !== "ADMIN") {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    await prisma.activity.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/activities/[slug] error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
