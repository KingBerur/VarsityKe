import { INITIAL_STUDENTS } from "@/lib/data";
import { EditProfileView } from "@/components/profile/EditProfileView";

export function generateStaticParams() {
  return [
    { username: "me" },
    ...INITIAL_STUDENTS.map((s) => ({ username: s.username })),
  ];
}

export default function EditStudentProfilePage() {
  return <EditProfileView />;
}
