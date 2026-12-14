import { INITIAL_COMMUNITIES } from "@/lib/communities/data";
import { CommunityProfile } from "@/components/communities/CommunityProfile";

export function generateStaticParams() {
  return INITIAL_COMMUNITIES.map((c) => ({ id: c.id }));
}

export default async function CommunityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CommunityProfile communityId={id} />;
}
