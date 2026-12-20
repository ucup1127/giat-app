import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, sessionCookieOptions } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAppError, logSecurityEvent } from "@/lib/logger";

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120).toLowerCase(),
  phone: z.string().trim().max(30).optional(),
  password: z
    .string()
    .min(8)
    .max(128)
    .refine(
      (val) => /[A-Za-z]/.test(val) && /\d/.test(val),
      "Password must include letters and numbers"
    ),
  locale: z.enum(["id", "en"]).optional(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  try {
    const rate = checkRateLimit(`register:${ip}`, 5, 10 * 60_000);
    if (!rate.allowed) {
      logSecurityEvent("register_rate_limited", { ip });
      return NextResponse.json(
        { error: "TOO_MANY_REQUESTS" },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json({ error: "EMAIL_EXISTS" }, { status: 409 });
    }

    // Cost factor 12 for stronger password hashing
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone || null,
        passwordHash,
        locale: parsed.data.locale ?? "id",
        role: "USER", // Never allow self-assignment of ADMIN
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
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      locale: user.locale,
    });

    const cookieOpts = sessionCookieOptions();
    const res = NextResponse.json({
      user: { ...user, createdAt: user.createdAt.toISOString() },
    });
    res.cookies.set(cookieOpts.name, token, cookieOpts);
    return res;
  } catch (err) {
    logAppError("POST /api/auth/register", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
