import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, createSessionToken, sessionCookieOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: { ...user, createdAt: user.createdAt.toISOString() },
  });
}

const patchSchema = z.object({
  locale: z.enum(["id", "en"]).optional(),
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
});

export async function PATCH(req: Request) {
  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: current.id },
      data: {
        ...(parsed.data.locale ? { locale: parsed.data.locale } : {}),
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        locale: true,
        role: true,
        createdAt: true,
      },
    });

    const token = await createSessionToken({
      userId: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      locale: updated.locale,
    });

    const res = NextResponse.json({
      user: { ...updated, createdAt: updated.createdAt.toISOString() },
    });
    res.cookies.set(sessionCookieOptions().name, token, sessionCookieOptions());
    return res;
  } catch (err) {
    console.error("PATCH /api/auth/me error:", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
