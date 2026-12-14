import type { Community, CommunityPost } from "./types";

const ANCHOR_MS = Date.parse("2026-12-05T12:00:00.000Z");
const ago = (mins: number) => new Date(ANCHOR_MS - mins * 60_000).toISOString();

let postSeq = 0;
const post = (
  authorId: string,
  body: string,
  mins: number,
  opts: Partial<CommunityPost> = {}
): CommunityPost => ({
  id: `cp-${++postSeq}`,
  authorId,
  body,
  createdAt: ago(mins),
  likes: opts.likes ?? 0,
  comments: opts.comments ?? 0,
  liked: opts.liked ?? false,
  pinned: opts.pinned ?? false,
});

export const INITIAL_COMMUNITIES: Community[] = [
  {
    id: "uon-students",
    name: "University of Nairobi Students",
    description:
      "The official-ish hub for UoN students across all campuses — Chiromo, Main, Kikuyu and beyond. Share notes, find study buddies and hear about campus events.",
    category: "institution",
    type: "institution",
    institution: "University of Nairobi",
    cover: "aurora",
    memberCount: 1240,
    visibility: "public",
    joined: true,
    requested: false,
    blockedMembers: [],
    rules: [
      "Be respectful — no harassment or hate speech.",
      "Keep posts relevant to UoN campus life.",
      "No spam, scams or unauthorised advertising.",
      "Respect privacy; don’t share others’ personal info.",
    ],
    members: [
      { studentId: "stu-2", role: "admin" },
      { studentId: "stu-4", role: "moderator" },
      { studentId: "stu-1", role: "member" },
      { studentId: "stu-11", role: "member" },
    ],
    announcements: [
      post(
        "stu-2",
        "📌 Welcome! Introduce yourself with your campus and course. Keep this thread friendly.",
        600,
        { likes: 42, comments: 18, pinned: true }
      ),
    ],
    posts: [
      post(
        "stu-4",
        "Moot court tryouts are this Friday at the Main Campus law block. All years welcome.",
        95,
        { likes: 27, comments: 6 }
      ),
      post(
        "stu-11",
        "Economics study group forming for the postgrad cohort — DM me if interested.",
        240,
        { likes: 12, comments: 3 }
      ),
    ],
  },
  {
    id: "cs-students-ke",
    name: "Computer Science Students Kenya",
    description:
      "A nationwide community for CS students to compare notes on algorithms, distributed systems and everything in between. All campuses welcome.",
    category: "course",
    type: "course",
    course: "Computer Science",
    cover: "ocean",
    memberCount: 860,
    visibility: "public",
    joined: true,
    requested: false,
    blockedMembers: [],
    rules: [
      "Stay on topic — CS, tech and study help.",
      "No sharing of copyrighted course material.",
      "Be kind; beginners are welcome.",
      "No referral spam or crypto shilling.",
    ],
    members: [
      { studentId: "stu-3", role: "admin" },
      { studentId: "stu-10", role: "moderator" },
      { studentId: "stu-1", role: "member" },
      { studentId: "stu-2", role: "member" },
    ],
    announcements: [
      post(
        "stu-3",
        "📌 Weekly algorithm circle every Thursday 2 PM — rotating campuses. Reply to join.",
        300,
        { likes: 31, comments: 9, pinned: true }
      ),
    ],
    posts: [
      post(
        "stu-10",
        "First-year tip: read the docs before rewriting the whole assignment at midnight 😅",
        60,
        { likes: 48, comments: 11 }
      ),
    ],
  },
  {
    id: "student-entrepreneurs",
    name: "Kenyan Student Entrepreneurs",
    description:
      "Pitch decks, co-founders and demo-day drama. A community for students turning campus ideas into real products.",
    category: "entrepreneurship",
    type: "interest",
    cover: "sunset",
    memberCount: 540,
    visibility: "public",
    joined: false,
    requested: false,
    blockedMembers: [],
    rules: [
      "Share feedback, not just pitches.",
      "No pyramid schemes or get-rich-quick posts.",
      "Credit collaborators.",
      "Keep it constructive.",
    ],
    members: [
      { studentId: "stu-5", role: "admin" },
      { studentId: "stu-1", role: "member" },
      { studentId: "stu-8", role: "member" },
    ],
    announcements: [],
    posts: [
      post(
        "stu-5",
        "Looking for a CS co-builder for a campus transit app. DM me your GitHub.",
        180,
        { likes: 22, comments: 7 }
      ),
    ],
  },
  {
    id: "buildspace-ke",
    name: "Buildspace Kenya",
    description:
      "Show-and-tell for student builders. Ship side projects, swap stacks and find hackathon teammates.",
    category: "technology",
    type: "interest",
    cover: "forest",
    memberCount: 430,
    visibility: "public",
    joined: false,
    requested: false,
    blockedMembers: [],
    rules: [
      "Post what you built, not just what you plan to.",
      "Constructive feedback only.",
      "No unsolicited DMs or recruiting spam.",
      "Credit open-source work.",
    ],
    members: [
      { studentId: "stu-2", role: "admin" },
      { studentId: "stu-10", role: "moderator" },
    ],
    announcements: [],
    posts: [
      post(
        "stu-2",
        "Shipped a tiny AST visualiser for our compiler lab. Feedback welcome.",
        45,
        { likes: 39, comments: 8 }
      ),
    ],
  },
  {
    id: "strathmore-business",
    name: "Strathmore Business Society",
    description:
      "Case competitions, networking nights and startup exposure for Strathmore business students.",
    category: "business",
    type: "institution",
    institution: "Strathmore University",
    cover: "candy",
    memberCount: 310,
    visibility: "restricted",
    joined: false,
    requested: false,
    blockedMembers: [],
    rules: [
      "Strathmore students and invited guests only.",
      "Professional, respectful discourse.",
      "No poaching of members for external schemes.",
      "Confidential case material stays here.",
    ],
    members: [
      { studentId: "stu-5", role: "admin" },
      { studentId: "stu-4", role: "moderator" },
    ],
    announcements: [
      post(
        "stu-5",
        "📌 Case comp sign-ups close Friday. Restricted group — request to join for details.",
        420,
        { likes: 18, comments: 4, pinned: true }
      ),
    ],
    posts: [],
  },
  {
    id: "science-circle",
    name: "Science & Research Circle",
    description:
      "Undergrad and postgrad researchers sharing papers, lab tips and conference calls across Kenyan universities.",
    category: "science",
    type: "interest",
    cover: "mono",
    memberCount: 280,
    visibility: "public",
    joined: false,
    requested: false,
    blockedMembers: [],
    rules: [
      "Cite sources.",
      "No sharing paywalled papers illegally.",
      "Respect all fields of study.",
      "Keep debates civil.",
    ],
    members: [
      { studentId: "stu-7", role: "admin" },
      { studentId: "stu-11", role: "member" },
    ],
    announcements: [],
    posts: [
      post(
        "stu-7",
        "Reading group on community health data this weekend — all fields welcome.",
        360,
        { likes: 15, comments: 2 }
      ),
    ],
  },
  {
    id: "campus-football",
    name: "Campus Football League",
    description:
      "Inter-campus football banter, fixtures and friendly matches. Players, subs and fans all welcome.",
    category: "sports",
    type: "interest",
    cover: "forest",
    memberCount: 720,
    visibility: "public",
    joined: false,
    requested: false,
    blockedMembers: [],
    rules: [
      "No abuse of players or referees.",
      "Post real fixtures, not rumours.",
      "Respect all teams.",
      "No betting content.",
    ],
    members: [
      { studentId: "stu-2", role: "moderator" },
      { studentId: "stu-6", role: "member" },
    ],
    announcements: [],
    posts: [
      post(
        "stu-6",
        "JKUAT vs UoN friendly moved to Saturday 4 PM. Who’s in?",
        120,
        { likes: 33, comments: 12 }
      ),
    ],
  },
  {
    id: "creative-arts-collective",
    name: "Nairobi Creative Arts Collective",
    description:
      "Design, photography, poetry and everything in between. A space for student creatives to share and collaborate.",
    category: "creative-arts",
    type: "interest",
    cover: "candy",
    memberCount: 390,
    visibility: "public",
    joined: false,
    requested: false,
    blockedMembers: [],
    rules: [
      "Credit original creators.",
      "Give constructive critique.",
      "No AI-art without disclosure.",
      "Keep it welcoming.",
    ],
    members: [
      { studentId: "stu-9", role: "admin" },
      { studentId: "stu-4", role: "member" },
    ],
    announcements: [],
    posts: [
      post(
        "stu-9",
        "Photo walk around the Nairobi CBD this Sunday — bring any camera.",
        210,
        { likes: 26, comments: 5 }
      ),
    ],
  },
  {
    id: "open-mic-entertainment",
    name: "Open Mic & Entertainment",
    description:
      "Open-mic nights, gigs and campus entertainment. Restricted to keep the lineup organised.",
    category: "entertainment",
    type: "interest",
    cover: "sunset",
    memberCount: 610,
    visibility: "restricted",
    joined: false,
    requested: false,
    blockedMembers: [],
    rules: [
      "Performers and organisers only.",
      "No recording without consent.",
      "Respect the lineup.",
      "Keep content campus-appropriate.",
    ],
    members: [
      { studentId: "stu-9", role: "admin" },
      { studentId: "stu-7", role: "moderator" },
    ],
    announcements: [],
    posts: [],
  },
  {
    id: "student-life-hacks",
    name: "Student Life Hacks KE",
    description:
      "Cheap eats, study spots, hostel hacks and surviving campus on a budget. You’re a VarsityKe admin here — keep it tidy.",
    category: "student-life",
    type: "interest",
    cover: "ocean",
    memberCount: 980,
    visibility: "public",
    joined: true,
    requested: false,
    blockedMembers: ["stu-8"],
    rules: [
      "Share genuine tips, not ads.",
      "No hate or bullying.",
      "Respect privacy.",
      "Flag spam to the admins.",
    ],
    members: [
      { studentId: "stu-1", role: "admin" },
      { studentId: "stu-4", role: "moderator" },
      { studentId: "stu-6", role: "member" },
      { studentId: "stu-8", role: "member" },
    ],
    announcements: [
      post(
        "stu-1",
        "📌 Pin: Budget eats near Chiromo — list your go-to spots below.",
        500,
        { likes: 57, comments: 23, pinned: true }
      ),
    ],
    posts: [
      post(
        "stu-4",
        "The library rooftop is open late during exams. Quietest spot on campus.",
        75,
        { likes: 44, comments: 9 }
      ),
      post(
        "stu-6",
        "Found a cheap print shop near Juja gate — 2 bob a page for bulk.",
        300,
        { likes: 19, comments: 4 }
      ),
    ],
  },
  {
    id: "law-students-network",
    name: "Kenya Law Students Network",
    description:
      "Moot court, case briefs and legal career talk for law students across Kenyan campuses.",
    category: "course",
    type: "course",
    course: "Law",
    cover: "mono",
    memberCount: 340,
    visibility: "public",
    joined: false,
    requested: false,
    blockedMembers: [],
    rules: [
      "No sharing of exam content.",
      "Respect legal ethics.",
      "Cite cases.",
      "Keep it professional.",
    ],
    members: [
      { studentId: "stu-4", role: "admin" },
      { studentId: "stu-11", role: "member" },
    ],
    announcements: [],
    posts: [
      post(
        "stu-4",
        "Moot court briefs due next week — anyone want to pair up?",
        150,
        { likes: 14, comments: 3 }
      ),
    ],
  },
  {
    id: "ku-community",
    name: "Kenyatta University Community",
    description:
      "The KU student hub — Main campus, Ruiru and Kitui. Notes, events and everything KU.",
    category: "institution",
    type: "institution",
    institution: "Kenyatta University",
    cover: "aurora",
    memberCount: 1100,
    visibility: "public",
    joined: false,
    requested: false,
    blockedMembers: [],
    rules: [
      "Be respectful.",
      "Keep posts KU-related.",
      "No spam or scams.",
      "Respect privacy.",
    ],
    members: [
      { studentId: "stu-3", role: "admin" },
      { studentId: "stu-10", role: "moderator" },
    ],
    announcements: [],
    posts: [
      post(
        "stu-3",
        "KU tech week submissions are open — project demos welcome.",
        260,
        { likes: 21, comments: 6 }
      ),
    ],
  },
];