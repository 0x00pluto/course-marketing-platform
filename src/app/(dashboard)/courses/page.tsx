import { Suspense } from "react";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getCourseTermsWithPhases, getUsers } from "@/actions/course.actions";
import { can } from "@/lib/permissions/matrix";
import { CoursesPageClient } from "@/components/courses/courses-page-client";

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ selected?: string }>;
}) {
  const session = await auth();
  const user = session!.user;
  if (!can(user.role, "view", "course_term")) notFound();

  const params = await searchParams;
  const [terms, users] = await Promise.all([
    getCourseTermsWithPhases(),
    getUsers(),
  ]);

  return (
    <Suspense>
      <CoursesPageClient
        terms={terms}
        users={users}
        selectedId={params.selected}
        canCreate={can(user.role, "create", "course_term")}
      />
    </Suspense>
  );
}
