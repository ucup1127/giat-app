import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma, type ActivityCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeActivitySummary } from "@/lib/serializers";
import { slugify } from "@/lib/utils";
import { isSafeQrisImage } from "@/lib/security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAppError } from "@/lib/logger";

const VALID_CATEGORIES = new Set<string>([
  "TRIP",
  "SPORTS",
  "TOURING",
  "CREATIVE",
  "MEETUP",
  "OTHER",
]);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const q = searchParams.get("q")?.trim();

    const where: Prisma.ActivityWhereInput = {};
    if (category && VALID_CATEGORIES.has(category)) {
      where.category = category as ActivityCategory;
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { location: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { host: { name: { contains: q, mode: "insensitive" } } },
      ];
    }

    const activities = await prisma.activity.findMany({
      where,
      include: {
        host: { select: { name: true } },
        participants: { select: { status: true, amountPaid: true } },
        expenses: { select: { amount: true } },
      },
      orderBy: [{ eventDate: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({
      activities: activities.map(serializeActivitySummary),
    });
  } catch (err) {
    console.error("GET /api/activities error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

const paymentInfoSchema = z
  .object({
    bankName: z.string().trim().max(80).optional(),
    accountNumber: z.string().trim().max(80).optional(),
    accountHolder: z.string().trim().max(100).optional(),
    qrisImageUrl: z
      .string()
      .trim()
      .max(2_100_000)
      .refine(isSafeQrisImage, "Invalid QRIS image format or size (max 1.5MB PNG/JPG/WebP)")
      .optional(),
    qrisNote: z.string().trim().max(240).optional(),
    instructions: z.string().trim().max(500).optional(),
  })
  .optional()
  .nullable();

const createSchema = z.object({
  title: z.string().trim().min(4).max(120),
  category: z.enum(["TRIP", "SPORTS", "TOURING", "CREATIVE", "MEETUP", "OTHER"]),
  description: z.string().trim().min(10).max(2000),
  location: z.string().trim().min(2).max(200),
  eventDate: z.string().datetime(),
  maxQuota: z.number().int().min(1).max(500),
  feePerPerson: z.number().int().min(0).max(100_000_000),
  paymentInfo: paymentInfoSchema,
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`create-activity:${ip}`, 10, 10 * 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "TOO_MANY_REQUESTS" },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const slug = slugify(data.title);

    const paymentInfoJson = data.paymentInfo
      ? (Object.fromEntries(
          Object.entries(data.paymentInfo).filter(
            ([, v]) => typeof v === "string" && v.trim().length > 0
          )
        ) as Prisma.InputJsonValue)
      : Prisma.JsonNull;

    const activity = await prisma.activity.create({
      data: {
        slug,
        hostId: session.userId,
        title: data.title,
        category: data.category,
        description: data.description,
        location: data.location,
        eventDate: new Date(data.eventDate),
        maxQuota: data.maxQuota,
        feePerPerson: data.feePerPerson,
        paymentInfoJson,
        status: "OPEN",
        participants: {
          create: {
            userId: session.userId,
            name: session.name,
            contact: session.email,
            status: "CONFIRMED",
            paymentStatus: data.feePerPerson === 0 ? "PAID" : "UNPAID",
            amountPaid: 0,
          },
        },
      },
      include: {
        host: { select: { name: true } },
        participants: { select: { status: true, amountPaid: true } },
        expenses: { select: { amount: true } },
      },
    });

    return NextResponse.json(
      { activity: serializeActivitySummary(activity) },
      { status: 201 }
    );
  } catch (err) {
    logAppError("POST /api/activities", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
