import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeActivityDetail } from "@/lib/serializers";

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

    await prisma.expense.deleteMany({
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
    console.error("DELETE /api/activities/[slug]/expenses/[id] error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
