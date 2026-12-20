import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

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

    await prisma.activityMessage.deleteMany({
      where: { id, activityId: activity.id },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/activities/[slug]/messages/[id] error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
