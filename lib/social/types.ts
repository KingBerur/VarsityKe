export type NotificationCategory =
  | "followers"
  | "connections"
  | "likes"
  | "comments"
  | "mentions"
  | "messages"
  | "groups";

export interface SocialNotification {
  id: string;
  category: NotificationCategory;
  actorId: string;
  text: string;
  createdAt: string;
  read: boolean;
  postId?: string;
}

export type RequestStatus = "pending" | "accepted" | "declined";

export interface ConnectionRequest {
  id: string;
  studentId: string;
  direction: "incoming" | "outgoing";
  status: RequestStatus;
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: string;
  likes: number;
  liked: boolean;
  parentId?: string;
}

export const CATEGORY_META: Array<{
  id: NotificationCategory;
  label: string;
  short: string;
}> = [
  { id: "followers", label: "New followers", short: "Followers" },
  { id: "connections", label: "Connection requests", short: "Connections" },
  { id: "likes", label: "Likes", short: "Likes" },
  { id: "comments", label: "Comments", short: "Comments" },
  { id: "mentions", label: "Mentions", short: "Mentions" },
  { id: "messages", label: "New messages", short: "Messages" },
  { id: "groups", label: "Group invitations", short: "Groups" },
];