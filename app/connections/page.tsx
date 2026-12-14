"use client";

import { SocialProvider } from "@/lib/social/store";
import { ConnectionRequestsView } from "@/components/social/ConnectionRequestsView";

export default function ConnectionsPage() {
  return (
    <SocialProvider>
      <ConnectionRequestsView />
    </SocialProvider>
  );
}