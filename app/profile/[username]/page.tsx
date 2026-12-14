import { Suspense } from "react";
import { INITIAL_STUDENTS } from "@/lib/data";
import { ProfileView } from "@/components/profile/ProfileView";

export function generateStaticParams() {
  return [
    { username: "me" },
    ...INITIAL_STUDENTS.map((s) => ({ username: s.username })),
  ];
}

export default async function StudentProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  return (
    <Suspense fallback={null}>
      <ProfileView username={username} />
    </Suspense>
  );
}
