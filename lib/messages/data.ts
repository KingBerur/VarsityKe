import type { Conversation, MessageRequest } from "./types";

const ANCHOR_MS = Date.parse("2026-12-05T12:00:00.000Z");
const ago = (mins: number) => new Date(ANCHOR_MS - mins * 60_000).toISOString();

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    peerId: "stu-2",
    pinned: true,
    muted: false,
    unreadCount: 2,
    updatedAt: ago(6),
    messages: [
      {
        id: "m-2-1",
        senderId: "stu-2",
        body: "Hey Wanjiru! Are you joining the systems study group after the 4 PM lecture?",
        createdAt: ago(52),
        readAt: ago(50),
      },
      {
        id: "m-2-2",
        senderId: "stu-1",
        body: "Yes! Give me ten minutes to grab my notes from the lab.",
        createdAt: ago(49),
        readAt: ago(48),
      },
      {
        id: "m-2-3",
        senderId: "stu-2",
        body: "Perfect. I booked the quiet room on level 4 at Chiromo.",
        createdAt: ago(20),
        replyToId: "m-2-2",
        reactions: { "👍": ["stu-1"] },
      },
      {
        id: "m-2-4",
        senderId: "stu-2",
        body: "Bring the compiler slides too — I want to compare AST notes.",
        createdAt: ago(6),
      },
    ],
  },
  {
    peerId: "stu-3",
    pinned: false,
    muted: false,
    unreadCount: 1,
    updatedAt: ago(95),
    messages: [
      {
        id: "m-3-1",
        senderId: "stu-3",
        body: "Saw you’re in CS at UoN too — would love to compare notes on distributed systems.",
        createdAt: ago(190),
        readAt: ago(180),
      },
      {
        id: "m-3-2",
        senderId: "stu-1",
        body: "Absolutely. I’m free Thursday afternoon if that works for you.",
        createdAt: ago(120),
        readAt: ago(118),
      },
      {
        id: "m-3-3",
        senderId: "stu-3",
        body: "Thursday works. I’ll send a KU study-circle invite — other campuses welcome!",
        createdAt: ago(95),
        reactions: { "🔥": ["stu-1"], "❤️": ["stu-1"] },
      },
    ],
  },
  {
    peerId: "stu-5",
    pinned: false,
    muted: true,
    unreadCount: 0,
    updatedAt: ago(520),
    messages: [
      {
        id: "m-5-1",
        senderId: "stu-5",
        body: "Still looking for a technical partner for our Strathmore demo day if you’re keen.",
        createdAt: ago(520),
        readAt: ago(500),
      },
      {
        id: "m-5-2",
        senderId: "stu-1",
        body: "I might be. Send over the pitch deck and I’ll take a look this weekend.",
        createdAt: ago(505),
        readAt: ago(503),
      },
    ],
  },
  {
    peerId: "stu-10",
    pinned: false,
    muted: false,
    unreadCount: 0,
    updatedAt: ago(1440),
    messages: [
      {
        id: "m-10-1",
        senderId: "stu-1",
        body: "Hey Elias, welcome to VarsityKe! Great to have another first-year CS student here.",
        createdAt: ago(1440),
        readAt: ago(1430),
      },
    ],
  },
];

export const INITIAL_REQUESTS: MessageRequest[] = [
  {
    id: "req-1",
    senderId: "stu-4",
    status: "pending",
    createdAt: ago(38),
    message: {
      id: "req-1-m",
      senderId: "stu-4",
      body: "Hi Wanjiru, I’m Sara from Moot Court. A friend said you’re building a campus app — mind if I pick your brain for five minutes?",
      createdAt: ago(38),
    },
  },
  {
    id: "req-2",
    senderId: "stu-7",
    status: "pending",
    createdAt: ago(140),
    message: {
      id: "req-2-m",
      senderId: "stu-7",
      body: "Hey! Grace here, final-year medicine at Moi. Are you the one organising the inter-campus hackathon?",
      createdAt: ago(140),
    },
  },
  {
    id: "req-3",
    senderId: "stu-9",
    status: "pending",
    createdAt: ago(300),
    message: {
      id: "req-3-m",
      senderId: "stu-9",
      body: "Hi, Fatma from USIU. I’d love to collaborate on a story about student tech projects. Can we chat?",
      createdAt: ago(300),
    },
  },
];