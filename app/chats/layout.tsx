"use client";

import { MessagesProvider } from "@/lib/messages/store";

export default function ChatsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MessagesProvider>{children}</MessagesProvider>;
}