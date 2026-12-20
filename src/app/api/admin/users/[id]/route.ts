import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { logAppError, logSecurityEvent } from "@/lib/logger";
import { getClientIp } from "@/lib/rate-limit";

async function requireAdmin() {
  const session = await getSession();
  if (!session) return { error: "UNAUTHORIZED" as const, status: 401 as const };

  // Re-verify ADMIN role directly from DB to prevent stale-token privilege escalation
  const dbUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, role: true },
  });
  if (!dbUser || dbUser.role !== "ADMIN") {
    return { error: "FORBIDDEN" as const, status: 403 as const };
  }
  return { admin: dbUser };
}

const patchUserSchema = z.object({
  role: z.enum(["USER", "ADMIN"]),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(req);
  try {
    const auth = await requireAdmin();
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    if (id === auth.admin.id) {
      return NextResponse.json(
        { error: "CANNOT_MODIFY_SELF" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { role: parsed.data.role },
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

    logSecurityEvent("admin_role_changed", {
      ip,
      userId: auth.admin.id,
      reason: `target=${id} role=${parsed.data.role}`,
    });

    return NextResponse.json({
      user: { ...updated, createdAt: updated.createdAt.toISOString() },
    });
  } catch (err) {
    logAppError("PATCH /api/admin/users/[id]", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(req);
  try {
    const auth = await requireAdmin();
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id } = await params;
    if (id === auth.admin.id) {
      return NextResponse.json(
        { error: "CANNOT_DELETE_SELF" },
        { status: 400 }
      );
    }

    await prisma.user.delete({ where: { id } });
    logSecurityEvent("admin_user_deleted", {
      ip,
      userId: auth.admin.id,
      reason: `target=${id}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    logAppError("DELETE /api/admin/users/[id]", err);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
