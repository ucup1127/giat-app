import type {
  ActivityStatusKey,
  CategoryKey,
  Locale,
  ParticipantStatusKey,
  PaymentStatusKey,
} from "./i18n/types";

export interface PaymentInfo {
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
  qrisImageUrl?: string;
  qrisNote?: string;
  instructions?: string;
}

export interface SerializedUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  locale: Locale;
  role: "USER" | "ADMIN";
  createdAt: string;
}

export interface SerializedParticipant {
  id: string;
  activityId: string;
  userId: string | null;
  name: string;
  contact: string;
  status: ParticipantStatusKey;
  paymentStatus: PaymentStatusKey;
  amountPaid: number;
  assignedTask: string | null;
  joinedAt: string;
}

export interface SerializedTaskItem {
  id: string;
  activityId: string;
  title: string;
  assigneeName: string | null;
  isCompleted: boolean;
  createdAt: string;
}

export interface SerializedExpense {
  id: string;
  activityId: string;
  title: string;
  amount: number;
  paidBy: string;
  receiptUrl: string | null;
  createdAt: string;
}

export interface SerializedMessage {
  id: string;
  activityId: string;
  userId: string | null;
  senderName: string;
  isHost: boolean;
  content: string;
  createdAt: string;
}

export interface ActivitySummaryDTO {
  id: string;
  slug: string;
  hostId: string;
  hostName: string;
  title: string;
  category: CategoryKey;
  description: string;
  location: string;
  eventDate: string;
  maxQuota: number;
  feePerPerson: number;
  status: ActivityStatusKey;
  createdAt: string;
  confirmedCount: number;
  waitlistCount: number;
  totalCollected: number;
  totalExpenses: number;
}

export interface ActivityDetailDTO extends ActivitySummaryDTO {
  paymentInfo: PaymentInfo | null;
  participants: SerializedParticipant[];
  taskItems: SerializedTaskItem[];
  expenses: SerializedExpense[];
}
