import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, sessionCookieOptions } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyTotp } from "@/lib/security";
import { logAppError, logSecurityEvent } from "@/lib/logger";

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1).max(128),
  totpCode: z.string().trim().max(10).optional(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 400 });
    }

    // Rate limit brute-force login attempts (5 / minute per IP + email)
    const rate = checkRateLimit(
      `login:${ip}:${parsed.data.email}`,
      5,
      60_000
    );
    if (!rate.allowed) {
      logSecurityEvent("login_rate_limited", { ip, email: parsed.data.email });
      return NextResponse.json(
        { error: "TOO_MANY_REQUESTS" },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
    });

    if (!user) {
      logSecurityEvent("login_failed", { ip, email: parsed.data.email, reason: "not_found" });
      return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      logSecurityEvent("login_failed", { ip, email: parsed.data.email, reason: "bad_password" });
      return NextResponse.json({ error: "INVALID_CREDENTIALS" }, { status: 401 });
    }

    // Optional Admin MFA (RFC 6238 TOTP) when enabled via environment variables
    if (
      user.role === "ADMIN" &&
      process.env.ADMIN_MFA_REQUIRED === "true" &&
      process.env.ADMIN_TOTP_SECRET
    ) {
      const code = parsed.data.totpCode ?? "";
      if (!code) {
        return NextResponse.json({ error: "MFA_REQUIRED" }, { status: 401 });
      }
      if (!verifyTotp(code, process.env.ADMIN_TOTP_SECRET)) {
        logSecurityEvent("admin_mfa_failed", { ip, userId: user.id });
        return NextResponse.json({ error: "INVALID_MFA_CODE" }, { status: 401 });
      }
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      locale: user.locale,
    });

    const cookieOpts = sessionCookieOptions();
    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        locale: user.locale,
        role: user.role,
        createdAt: user.createdAt.toISOString(),
      },
    });
    res.cookies.set(cookieOpts.name, token, cookieOpts);
    return res;
  } catch (err) {
    logAppError("POST /api/auth/login", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
