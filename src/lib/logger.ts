function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "[redacted]";
  return `${local.slice(0, 2)}***@${domain}`;
}

export function logSecurityEvent(
  event: string,
  meta: {
    ip?: string;
    email?: string;
    userId?: string;
    path?: string;
    reason?: string;
  } = {}
) {
  const safeMeta = {
    ts: new Date().toISOString(),
    event,
    ...(meta.ip ? { ip: meta.ip } : {}),
    ...(meta.email ? { email: maskEmail(meta.email) } : {}),
    ...(meta.userId ? { userId: meta.userId } : {}),
    ...(meta.path ? { path: meta.path } : {}),
    ...(meta.reason ? { reason: meta.reason } : {}),
  };
  console.warn("[GIAT_SECURITY]", JSON.stringify(safeMeta));
}

export function logAppError(context: string, err: unknown) {
  const message = err instanceof Error ? err.message : "Unknown error";
  console.error(`[GIAT_ERROR] ${context}:`, message);
}
