import { notFound } from "next/navigation";
import Link from "next/link";
import { getCourseTerms } from "@/actions/course.actions";
import { auth } from "@/lib/auth";
import { canAny } from "@/lib/permissions/matrix";
import { Badge } from "@/components/ui/badge";
import {
  COURSE_TERM_STATUS_LABELS,
  USER_ROLE_LABELS,
  type CourseTermStatus,
  type UserRole,
} from "@/lib/constants";

export default async function MyCoursesPage() {
  const session = await auth();
  const role = session!.user.role as UserRole;

  if (!canAny(role, "material_plan") && role !== "sales" && role !== "course_owner") {
    notFound();
  }

  const terms = await getCourseTerms({ myOnly: true });
  const subtitle =
    role === "sales"
      ? "您被指派参与的销售课程"
      : role === "course_owner"
        ? "您负责的课程期数"
        : "您负责营销的课程期数";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">我的课程</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {terms.map((term) => (
          <Link
            key={term.id}
            href={`/courses/${term.id}`}
            className="rounded-xl border p-4 transition-colors hover:bg-muted/50"
          >
            <p className="font-medium">{term.termLabel}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              开课 {term.startDate}
            </p>
            <Badge variant="outline" className="mt-2">
              {COURSE_TERM_STATUS_LABELS[term.status as CourseTermStatus]}
            </Badge>
          </Link>
        ))}
        {terms.length === 0 && (
          <p className="col-span-full py-12 text-center text-muted-foreground">
            暂无负责的课程（{USER_ROLE_LABELS[role]}）
          </p>
        )}
      </div>
    </div>
  );
}
