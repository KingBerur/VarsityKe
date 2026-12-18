export type StudyYear =
  | "Year 1"
  | "Year 2"
  | "Year 3"
  | "Year 4"
  | "Year 5"
  | "Postgrad";

export const STUDY_YEARS: StudyYear[] = [
  "Year 1",
  "Year 2",
  "Year 3",
  "Year 4",
  "Year 5",
  "Postgrad",
];

export type PostTone = "aurora" | "slate" | "contrast";

export interface PostMedia {
  url: string;
  type: "image" | "video";
  alt?: string;
}

export type ConnectionStatus = "none" | "requested" | "incoming" | "connected";

export type AuthStage = "logged_out" | "onboarding" | "authenticated";

export interface Student {
  id: string;
  username: string;
  name: string;
  age: number;
  email: string;
  institution: string;
  course: string;
  year: StudyYear;
  online: boolean;
  avatarVariant: "gradient" | "elevated";
  bio?: string;
  avatarImage?: string;
  coverImage?: string;
}

export interface Post {
  id: string;
  authorId: string;
  body: string;
  tone: PostTone;
  createdAt: string;
  likes: number;
  comments: number;
  liked: boolean;
  saved: boolean;
  media?: PostMedia;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface ChatThread {
  peerId: string;
  messages: ChatMessage[];
}

export interface MatchInfo {
  sameCourse: boolean;
  sameCampus: boolean;
  score: number;
}
