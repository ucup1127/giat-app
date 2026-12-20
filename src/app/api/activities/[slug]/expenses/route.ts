import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeActivityDetail } from "@/lib/serializers";
import { isSafePublicUrl } from "@/lib/security";

const createExpenseSchema = z.object({
  title: z.string().trim().min(2).max(160),
  amount: z.number().int().min(1).max(100_000_000),
  paidBy: z.string().trim().min(2).max(80),
  receiptUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || isSafePublicUrl(v), "Invalid receipt URL")
    .nullable()
    .optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    const { slug } = await params;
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

    const body = await req.json();
    const parsed = createExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    await prisma.expense.create({
      data: {
        activityId: activity.id,
        title: parsed.data.title,
        amount: parsed.data.amount,
        paidBy: parsed.data.paidBy,
        receiptUrl: parsed.data.receiptUrl || null,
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
    console.error("POST /api/activities/[slug]/expenses error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
