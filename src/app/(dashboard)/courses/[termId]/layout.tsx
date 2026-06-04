import { getCourseTerm } from "@/actions/course.actions";
import { notFound } from "next/navigation";

export default async function CourseTermLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  const term = await getCourseTerm(termId);
  if (!term) notFound();

  return children;
}
