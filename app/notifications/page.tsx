"use client";

import { SocialProvider } from "@/lib/social/store";
import { NotificationsView } from "@/components/social/NotificationsView";

export default function NotificationsPage() {
  return (
    <SocialProvider>
      <NotificationsView />
    </SocialProvider>
  );
}