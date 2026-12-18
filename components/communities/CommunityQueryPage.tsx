"use client";

import { useSearchParams } from "next/navigation";
import { CommunityProfile } from "@/components/communities/CommunityProfile";

export function CommunityQueryPage() {
  const id = useSearchParams().get("id") ?? "";
  return <CommunityProfile communityId={id} />;
}
