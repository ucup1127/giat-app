import type { Locale, TaskStateKey } from "./i18n/types";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatCurrency(amount: number, locale: Locale = "id"): string {
  const num = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat(locale === "id" ? "id-ID" : "en-US", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(
  dateInput: string | Date,
  locale: Locale = "id"
): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(
  dateInput: string | Date,
  locale: Locale = "id"
): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "giat"}-${suffix}`;
}

export function getTaskState(task: {
  assigneeName: string | null;
  isCompleted: boolean;
}): TaskStateKey {
  if (task.isCompleted) return "READY";
  if (task.assigneeName && task.assigneeName.trim().length > 0) return "CLAIMED";
  return "AVAILABLE";
}

export function computeFinanceSummary(input: {
  feePerPerson: number;
  confirmedParticipants: Array<{ amountPaid: number }>;
  expenses: Array<{ amount: number }>;
}) {
  const confirmedCount = input.confirmedParticipants.length;
  const totalCollected = input.confirmedParticipants.reduce(
    (sum, p) => sum + (p.amountPaid || 0),
    0
  );
  const totalExpenses = input.expenses.reduce(
    (sum, e) => sum + (e.amount || 0),
    0
  );
  const totalTarget = confirmedCount * (input.feePerPerson || 0);
  const balance = totalCollected - totalExpenses;
  const perPersonDelta =
    confirmedCount > 0 ? Math.round(balance / confirmedCount) : 0;

  return {
    confirmedCount,
    totalCollected,
    totalExpenses,
    totalTarget,
    balance,
    perPersonDelta,
  };
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const REGION_ALIASES: Array<{ keywords: string[]; label: string }> = [
  { keywords: ["jakarta", "senayan", "kemang", "gambir", "menteng", "sudirman", "blok m", "scbd", "tebet", "bintaro"], label: "Jakarta" },
  { keywords: ["bandung", "dago", "lembang", "ciwidey", "braga"], label: "Bandung" },
  { keywords: ["yogyakarta", "jogja", "malioboro", "sleman", "bantul", "kaliurang"], label: "Yogyakarta" },
  { keywords: ["surabaya", "sidoarjo"], label: "Surabaya" },
  { keywords: ["malang", "batu", "bromo"], label: "Malang" },
  { keywords: ["dieng", "wonosobo", "prau", "patak banteng"], label: "Dieng / Wonosobo" },
  { keywords: ["purwokerto", "baturraden", "banyumas", "slamet"], label: "Purwokerto" },
  { keywords: ["semarang", "ungaran"], label: "Semarang" },
  { keywords: ["solo", "surakarta"], label: "Solo" },
  { keywords: ["bogor", "puncak", "sentul"], label: "Bogor" },
  { keywords: ["depok"], label: "Depok" },
  { keywords: ["tangerang", "bsd", "serpong"], label: "Tangerang" },
  { keywords: ["bekasi"], label: "Bekasi" },
  { keywords: ["bali", "ubud", "canggu", "denpasar", "kuta", "seminyak"], label: "Bali" },
  { keywords: ["lombok", "rinjani", "mataram"], label: "Lombok" },
  { keywords: ["medan"], label: "Medan" },
  { keywords: ["makassar"], label: "Makassar" },
  { keywords: ["garut", "papandayan"], label: "Garut" },
  { keywords: ["cirebon"], label: "Cirebon" },
  { keywords: ["palembang"], label: "Palembang" },
];

export function extractRegions(location: string): string[] {
  const lower = location.toLowerCase();
  const matched = new Set<string>();

  for (const entry of REGION_ALIASES) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      matched.add(entry.label);
    }
  }

  if (matched.size > 0) {
    return Array.from(matched);
  }

  // Fallback for custom cities: take last comma-separated segment cleanly
  const cleaned = location.replace(/\([^)]*\)/g, "").trim();
  const parts = cleaned.split(",").map((s) => s.trim()).filter(Boolean);
  if (parts.length > 0) {
    const candidate = parts[parts.length - 1];
    if (candidate.length >= 2 && candidate.length <= 32) {
      return [candidate];
    }
  }

  return [];
}

export function activityMatchesRegion(location: string, selectedRegion: string): boolean {
  if (!selectedRegion || selectedRegion === "ALL") return true;
  const regions = extractRegions(location);
  if (regions.includes(selectedRegion)) return true;
  return location.toLowerCase().includes(selectedRegion.toLowerCase());
}
