import { INITIAL_COMMUNITIES } from "@/lib/communities/data";
import { CommunityMembers } from "@/components/communities/CommunityMembers";

export function generateStaticParams() {
  return INITIAL_COMMUNITIES.map((c) => ({ id: c.id }));
}

export default async function CommunityMembersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CommunityMembers communityId={id} />;
}
