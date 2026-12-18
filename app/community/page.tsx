import { Suspense } from "react";
import { CommunityQueryPage } from "@/components/communities/CommunityQueryPage";

export default function CommunityPage() {
  return (
    <Suspense fallback={null}>
      <CommunityQueryPage />
    </Suspense>
  );
}
