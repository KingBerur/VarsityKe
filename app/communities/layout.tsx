"use client";

import { CommunitiesProvider } from "@/lib/communities/store";

export default function CommunitiesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CommunitiesProvider>{children}</CommunitiesProvider>;
}