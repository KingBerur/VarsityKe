import { INITIAL_POSTS } from "@/lib/data";
import { PostDetailClient } from "@/components/social/PostDetailClient";

export function generateStaticParams() {
  return INITIAL_POSTS.map((p) => ({ id: p.id }));
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PostDetailClient postId={id} />;
}
