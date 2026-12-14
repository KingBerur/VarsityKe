export type CommunityCategory =
  | "institution"
  | "course"
  | "technology"
  | "entrepreneurship"
  | "business"
  | "science"
  | "sports"
  | "creative-arts"
  | "entertainment"
  | "student-life";

export type CommunityType = "institution" | "course" | "interest";

export type CommunityVisibility = "public" | "restricted";

export type MemberRole = "admin" | "moderator" | "member";

export interface CommunityMember {
  studentId: string;
  role: MemberRole;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
  likes: number;
  comments: number;
  liked?: boolean;
  pinned?: boolean;
}

export interface Community {
  id: string;
  name: string;
  description: string;
  category: CommunityCategory;
  type: CommunityType;
  institution?: string;
  course?: string;
  cover: string;
  memberCount: number;
  visibility: CommunityVisibility;
  rules: string[];
  members: CommunityMember[];
  posts: CommunityPost[];
  announcements: CommunityPost[];
  joined: boolean;
  requested: boolean;
  blockedMembers: string[];
}

export type CommunityFilter =
  | "all"
  | "my-institution"
  | "my-course"
  | CommunityCategory;

export interface CategoryMeta {
  id: CommunityFilter;
  label: string;
}

export const CATEGORY_FILTERS: CategoryMeta[] = [
  { id: "all", label: "All" },
  { id: "my-institution", label: "My Institution" },
  { id: "my-course", label: "My Course" },
  { id: "technology", label: "Technology" },
  { id: "entrepreneurship", label: "Entrepreneurship" },
  { id: "business", label: "Business" },
  { id: "science", label: "Science" },
  { id: "sports", label: "Sports" },
  { id: "creative-arts", label: "Creative Arts" },
  { id: "entertainment", label: "Entertainment" },
  { id: "student-life", label: "Student Life" },
];

export const CATEGORY_LABELS: Record<CommunityCategory, string> = {
  institution: "Institution",
  course: "Course",
  technology: "Technology",
  entrepreneurship: "Entrepreneurship",
  business: "Business",
  science: "Science",
  sports: "Sports",
  "creative-arts": "Creative Arts",
  entertainment: "Entertainment",
  "student-life": "Student Life",
};

export const TYPE_LABELS: Record<CommunityType, string> = {
  institution: "Institution",
  course: "Course",
  interest: "Interest",
};

export const COVER_PRESETS: Array<{ id: string; label: string }> = [
  { id: "aurora", label: "Aurora" },
  { id: "ocean", label: "Ocean" },
  { id: "sunset", label: "Sunset" },
  { id: "forest", label: "Forest" },
  { id: "candy", label: "Candy" },
  { id: "mono", label: "Mono" },
];

export type ReportTarget = "community" | "member";

export const REPORT_REASONS: Array<{ id: string; label: string }> = [
  { id: "spam", label: "Spam or misleading" },
  { id: "harassment", label: "Harassment or bullying" },
  { id: "hate", label: "Hateful or discriminatory content" },
  { id: "inappropriate", label: "Inappropriate content" },
  { id: "impersonation", label: "Impersonation or fake identity" },
  { id: "other", label: "Something else" },
];