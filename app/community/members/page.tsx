import { Suspense } from "react";
import { CommunityMembersQueryPage } from "@/components/communities/CommunityMembersQueryPage";

export default function CommunityMembersPage() {
  return (
    <Suspense fallback={null}>
      <CommunityMembersQueryPage />
    </Suspense>
  );
}
