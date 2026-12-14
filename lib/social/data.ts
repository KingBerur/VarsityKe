import type {
  Comment,
  ConnectionRequest,
  SocialNotification,
} from "./types";

const minsAgo = (m: number) =>
  new Date(Date.now() - m * 60_000).toISOString();

export const INITIAL_NOTIFICATIONS: SocialNotification[] = [
  {
    id: "n-1",
    category: "followers",
    actorId: "stu-3",
    text: "started following you.",
    createdAt: minsAgo(6),
    read: false,
  },
  {
    id: "n-2",
    category: "connections",
    actorId: "stu-5",
    text: "sent you a connection request.",
    createdAt: minsAgo(24),
    read: false,
  },
  {
    id: "n-3",
    category: "likes",
    actorId: "stu-2",
    text: "liked your post.",
    createdAt: minsAgo(48),
    read: false,
    postId: "post-6",
  },
  {
    id: "n-4",
    category: "comments",
    actorId: "stu-4",
    text: "commented on your post: “This is exactly what our study group needed.”",
    createdAt: minsAgo(95),
    read: false,
    postId: "post-6",
  },
  {
    id: "n-5",
    category: "mentions",
    actorId: "stu-10",
    text: "mentioned you in a comment: “@wanjiru.kamau you have to see this.”",
    createdAt: minsAgo(140),
    read: true,
    postId: "post-4",
  },
  {
    id: "n-6",
    category: "messages",
    actorId: "stu-2",
    text: "sent you a message.",
    createdAt: minsAgo(180),
    read: false,
  },
  {
    id: "n-7",
    category: "connections",
    actorId: "stu-7",
    text: "accepted your connection request.",
    createdAt: minsAgo(260),
    read: true,
  },
  {
    id: "n-8",
    category: "groups",
    actorId: "stu-3",
    text: "invited you to join “Distributed Systems Study Circle”.",
    createdAt: minsAgo(320),
    read: false,
  },
  {
    id: "n-9",
    category: "likes",
    actorId: "stu-5",
    text: "and 12 others liked your post.",
    createdAt: minsAgo(420),
    read: true,
    postId: "post-6",
  },
  {
    id: "n-10",
    category: "followers",
    actorId: "stu-11",
    text: "started following you.",
    createdAt: minsAgo(600),
    read: true,
  },
  {
    id: "n-11",
    category: "comments",
    actorId: "stu-8",
    text: "replied to your comment.",
    createdAt: minsAgo(720),
    read: true,
    postId: "post-2",
  },
  {
    id: "n-12",
    category: "messages",
    actorId: "stu-9",
    text: "sent you a new message.",
    createdAt: minsAgo(900),
    read: true,
  },
];

export const INITIAL_REQUESTS: ConnectionRequest[] = [
  {
    id: "r-1",
    studentId: "stu-3",
    direction: "incoming",
    status: "pending",
    createdAt: minsAgo(24),
  },
  {
    id: "r-2",
    studentId: "stu-5",
    direction: "incoming",
    status: "pending",
    createdAt: minsAgo(120),
  },
  {
    id: "r-3",
    studentId: "stu-7",
    direction: "incoming",
    status: "pending",
    createdAt: minsAgo(300),
  },
  {
    id: "r-4",
    studentId: "stu-2",
    direction: "outgoing",
    status: "pending",
    createdAt: minsAgo(45),
  },
];

/** Suggested connections: students with no request yet. */
export const SUGGESTED_IDS = ["stu-4", "stu-6", "stu-9", "stu-12"];

export const INITIAL_COMMENTS: Comment[] = [
  {
    id: "c-1",
    postId: "post-1",
    authorId: "stu-1",
    body: "The AST parser lab is brutal but so worth it. Who else is still debugging?",
    createdAt: minsAgo(20),
    likes: 4,
    liked: false,
  },
  {
    id: "c-2",
    postId: "post-1",
    authorId: "stu-3",
    body: "Count me in — I can bring my notes from the 2 PM lecture.",
    createdAt: minsAgo(14),
    likes: 2,
    liked: false,
  },
  {
    id: "c-3",
    postId: "post-1",
    authorId: "stu-4",
    body: "Same here. The trick was reading the docs before rewriting everything at midnight.",
    createdAt: minsAgo(9),
    likes: 1,
    liked: false,
    parentId: "c-1",
  },
  {
    id: "c-4",
    postId: "post-2",
    authorId: "stu-5",
    body: "I'll be there! Bringing a CS friend who's building on campus transit.",
    createdAt: minsAgo(70),
    likes: 3,
    liked: false,
  },
];