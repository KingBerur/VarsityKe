export type MessageReaction = "❤️" | "👍" | "😂" | "😮" | "😢" | "🔥";

export const REACTION_OPTIONS: MessageReaction[] = [
  "❤️",
  "👍",
  "😂",
  "😮",
  "😢",
  "🔥",
];

export type AttachmentKind = "image" | "file";

export interface MessageAttachment {
  url: string;
  kind: AttachmentKind;
  name?: string;
  sizeLabel?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  replyToId?: string;
  reactions?: Record<string, string[]>;
  attachment?: MessageAttachment;
  deleted?: boolean;
  readAt?: string;
}

export interface Conversation {
  peerId: string;
  messages: ChatMessage[];
  pinned: boolean;
  muted: boolean;
  unreadCount: number;
  updatedAt: string;
  draft?: string;
}

export type MessageRequestStatus = "pending" | "accepted" | "declined";

export interface MessageRequest {
  id: string;
  senderId: string;
  message: ChatMessage;
  createdAt: string;
  status: MessageRequestStatus;
}

export type ReportReason =
  | "spam"
  | "harassment"
  | "inappropriate"
  | "impersonation"
  | "other";

export const REPORT_REASONS: Array<{ id: ReportReason; label: string }> = [
  { id: "spam", label: "Spam or misleading" },
  { id: "harassment", label: "Harassment or bullying" },
  { id: "inappropriate", label: "Inappropriate content" },
  { id: "impersonation", label: "Pretending to be someone else" },
  { id: "other", label: "Something else" },
];

export interface MessagePrivacy {
  showActiveStatus: boolean;
  readReceipts: boolean;
}

export interface MessagesState {
  conversations: Conversation[];
  requests: MessageRequest[];
  blocked: string[];
  privacy: MessagePrivacy;
}