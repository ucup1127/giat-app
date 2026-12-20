import type {
  Activity,
  Expense,
  Participant,
  TaskItem,
  User,
} from "@prisma/client";
import type {
  ActivityDetailDTO,
  ActivitySummaryDTO,
  PaymentInfo,
} from "./types";
import { isSafeHttpUrl, isSafeQrisImage } from "./security";

export function parsePaymentInfo(raw: unknown): PaymentInfo | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const rawQris =
    typeof obj.qrisImageUrl === "string" ? obj.qrisImageUrl : undefined;
  const info: PaymentInfo = {
    bankName: typeof obj.bankName === "string" ? obj.bankName : undefined,
    accountNumber:
      typeof obj.accountNumber === "string" ? obj.accountNumber : undefined,
    accountHolder:
      typeof obj.accountHolder === "string" ? obj.accountHolder : undefined,
    qrisImageUrl: rawQris && isSafeQrisImage(rawQris) ? rawQris : undefined,
    qrisNote: typeof obj.qrisNote === "string" ? obj.qrisNote : undefined,
    instructions:
      typeof obj.instructions === "string" ? obj.instructions : undefined,
  };
  const hasAny = Object.values(info).some(
    (v) => typeof v === "string" && v.trim().length > 0
  );
  return hasAny ? info : null;
}

export function serializeActivitySummary(
  activity: Activity & {
    host: Pick<User, "name">;
    participants: Array<Pick<Participant, "status" | "amountPaid">>;
    expenses: Array<Pick<Expense, "amount">>;
  }
): ActivitySummaryDTO {
  const confirmed = activity.participants.filter(
    (p) => p.status === "CONFIRMED"
  );
  const waitlist = activity.participants.filter((p) => p.status === "WAITLIST");
  const totalCollected = confirmed.reduce((s, p) => s + p.amountPaid, 0);
  const totalExpenses = activity.expenses.reduce((s, e) => s + e.amount, 0);

  return {
    id: activity.id,
    slug: activity.slug,
    hostId: activity.hostId,
    hostName: activity.host.name,
    title: activity.title,
    category: activity.category,
    description: activity.description,
    location: activity.location,
    eventDate: activity.eventDate.toISOString(),
    maxQuota: activity.maxQuota,
    feePerPerson: activity.feePerPerson,
    status: activity.status,
    createdAt: activity.createdAt.toISOString(),
    confirmedCount: confirmed.length,
    waitlistCount: waitlist.length,
    totalCollected,
    totalExpenses,
  };
}

export function serializeActivityDetail(
  activity: Activity & {
    host: Pick<User, "name">;
    participants: Participant[];
    taskItems: TaskItem[];
    expenses: Expense[];
  }
): ActivityDetailDTO {
  const summary = serializeActivitySummary(activity);

  return {
    ...summary,
    paymentInfo: parsePaymentInfo(activity.paymentInfoJson),
    participants: activity.participants.map((p) => ({
      id: p.id,
      activityId: p.activityId,
      userId: p.userId,
      name: p.name,
      contact: p.contact,
      status: p.status,
      paymentStatus: p.paymentStatus,
      amountPaid: p.amountPaid,
      assignedTask: p.assignedTask,
      joinedAt: p.joinedAt.toISOString(),
    })),
    taskItems: activity.taskItems.map((t) => ({
      id: t.id,
      activityId: t.activityId,
      title: t.title,
      assigneeName: t.assigneeName,
      isCompleted: t.isCompleted,
      createdAt: t.createdAt.toISOString(),
    })),
    expenses: activity.expenses.map((e) => ({
      id: e.id,
      activityId: e.activityId,
      title: e.title,
      amount: e.amount,
      paidBy: e.paidBy,
      receiptUrl:
        e.receiptUrl && isSafeHttpUrl(e.receiptUrl) ? e.receiptUrl : null,
      createdAt: e.createdAt.toISOString(),
    })),
  };
}
