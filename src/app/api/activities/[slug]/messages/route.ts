import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(req.url);
    const afterParam = searchParams.get("after");

    const activity = await prisma.activity.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!activity) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const afterDate =
      afterParam && !Number.isNaN(Date.parse(afterParam))
        ? new Date(afterParam)
        : null;

    const messages = await prisma.activityMessage.findMany({
      where: {
        activityId: activity.id,
        ...(afterDate ? { createdAt: { gt: afterDate } } : {}),
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    });

    return NextResponse.json({
      messages: messages.map((m) => ({
        id: m.id,
        activityId: m.activityId,
        userId: m.userId,
        senderName: m.senderName,
        isHost: m.isHost,
        content: m.content,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("GET /api/activities/[slug]/messages error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

const createMessageSchema = z.object({
  senderName: z.string().trim().min(2).max(60),
  content: z.string().trim().min(1).max(600),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`messages:${ip}`, 20, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "TOO_MANY_REQUESTS" },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const { slug } = await params;
    const body = await req.json();
    const parsed = createMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const [session, activity] = await Promise.all([
      getSession(),
      prisma.activity.findUnique({
        where: { slug },
        select: { id: true, hostId: true },
      }),
    ]);

    if (!activity) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const isHost = Boolean(
      session && (session.userId === activity.hostId || session.role === "ADMIN")
    );

    const created = await prisma.activityMessage.create({
      data: {
        activityId: activity.id,
        userId: session?.userId ?? null,
        senderName: session?.name ?? parsed.data.senderName,
        isHost,
        content: parsed.data.content,
      },
    });

    return NextResponse.json(
      {
        message: {
          id: created.id,
          activityId: created.activityId,
          userId: created.userId,
          senderName: created.senderName,
          isHost: created.isHost,
          content: created.content,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/activities/[slug]/messages error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
