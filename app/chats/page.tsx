import { Suspense } from "react";
import { MessagesInbox } from "@/components/messages/MessagesInbox";

export default function ChatsPage() {
  return (
    <Suspense fallback={null}>
      <MessagesInbox />
    </Suspense>
  );
}