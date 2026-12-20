import crypto from "node:crypto";

const ALLOWED_IMAGE_DATA_PREFIXES = [
  "data:image/png;base64,",
  "data:image/jpeg;base64,",
  "data:image/jpg;base64,",
  "data:image/webp;base64,",
];

export const MAX_UPLOAD_BYTES = 1_500_000; // 1.5 MB

/**
 * Validates that a URL uses only http: or https: (blocks javascript:, vbscript:, data:, file:, etc.).
 */
export function isSafeHttpUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * SSRF guard for any server-side outbound URL checks.
 * Rejects non-HTTP(S) schemes, localhost, loopback, link-local, metadata, and RFC1918 private ranges.
 */
export function isSafePublicUrl(raw: string): boolean {
  if (!isSafeHttpUrl(raw)) return false;
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase();

    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "169.254.169.254" ||
      host === "metadata.google.internal"
    ) {
      return false;
    }

    // Block RFC1918 private IPv4 ranges
    const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipv4) {
      const a = Number(ipv4[1]);
      const b = Number(ipv4[2]);
      if (a === 10) return false;
      if (a === 127) return false;
      if (a === 169 && b === 254) return false;
      if (a === 172 && b >= 16 && b <= 31) return false;
      if (a === 192 && b === 168) return false;
      if (a === 0) return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Strict upload validator for QRIS images.
 * Accepts ONLY png/jpeg/webp base64 data URLs <= 1.5 MB decoded. Explicitly rejects SVG (XSS vector).
 */
export function isSafeImageDataUrl(raw: string): boolean {
  const lower = raw.slice(0, 40).toLowerCase();
  const matchedPrefix = ALLOWED_IMAGE_DATA_PREFIXES.find((p) =>
    lower.startsWith(p)
  );
  if (!matchedPrefix) return false;

  const base64Part = raw.slice(matchedPrefix.length);
  if (!/^[A-Za-z0-9+/=]+$/.test(base64Part)) return false;

  const approxBytes = Math.floor((base64Part.length * 3) / 4);
  if (approxBytes <= 0 || approxBytes > MAX_UPLOAD_BYTES) return false;

  // Verify basic binary magic bytes to prevent disguised payloads
  const head = Buffer.from(base64Part.slice(0, 24), "base64");
  const isPng =
    head.length >= 4 &&
    head[0] === 0x89 &&
    head[1] === 0x50 &&
    head[2] === 0x4e &&
    head[3] === 0x47;
  const isJpeg =
    head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isWebp =
    head.length >= 12 &&
    head.subarray(0, 4).toString("ascii") === "RIFF" &&
    head.subarray(8, 12).toString("ascii") === "WEBP";

  return isPng || isJpeg || isWebp;
}

/**
 * Validates either a safe HTTPS/HTTP image URL or a vetted png/jpeg/webp base64 data URL.
 */
export function isSafeQrisImage(raw: string): boolean {
  if (!raw || !raw.trim()) return true;
  if (raw.startsWith("data:")) return isSafeImageDataUrl(raw);
  return isSafePublicUrl(raw);
}

/**
 * Constant-time string equality check (prevents timing side-channels).
 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * HMAC-SHA256 webhook signature verifier ready for future payment gateway webhooks.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");
  return safeEqual(signatureHeader.replace(/^sha256=/, ""), expected);
}

/**
 * Minimal RFC 6238 TOTP verifier (SHA-1, 6 digits, 30s window, ±1 drift) for optional Admin MFA.
 */
function base32ToBuffer(base32: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const cleaned = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = "";
  for (const ch of cleaned) {
    const val = alphabet.indexOf(ch);
    if (val >= 0) bits += val.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

export function verifyTotp(code: string, base32Secret: string): boolean {
  if (!/^\d{6}$/.test(code) || !base32Secret) return false;
  const key = base32ToBuffer(base32Secret);
  if (key.length === 0) return false;
  const epochStep = Math.floor(Date.now() / 1000 / 30);

  for (let drift = -1; drift <= 1; drift++) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(epochStep + drift));
    const hmac = crypto.createHmac("sha1", key).update(counter).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);
    const otp = String(binary % 1_000_000).padStart(6, "0");
    if (safeEqual(otp, code)) return true;
  }
  return false;
}
