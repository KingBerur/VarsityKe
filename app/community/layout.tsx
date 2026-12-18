"use client";

import { CommunitiesProvider } from "@/lib/communities/store";

export default function CommunityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CommunitiesProvider>{children}</CommunitiesProvider>;
}
