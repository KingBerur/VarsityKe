"use client";

import { useSearchParams } from "next/navigation";
import { CommunityMembers } from "@/components/communities/CommunityMembers";

export function CommunityMembersQueryPage() {
  const id = useSearchParams().get("id") ?? "";
  return <CommunityMembers communityId={id} />;
}
