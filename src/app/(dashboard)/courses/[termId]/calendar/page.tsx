import { getMarketingCalendar, getCourseTerm } from "@/actions/course.actions";
import { can } from "@/lib/permissions/matrix";
import { requireTermPageAccess } from "@/lib/permissions/term-access";
import { CalendarEditor } from "@/components/calendar/calendar-editor";
import { notFound } from "next/navigation";

export default async function CalendarPage({
  params,
}: {
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  const { user, ctx } = await requireTermPageAccess(termId, "calendar_gantt");
  const [calendar, term] = await Promise.all([
    getMarketingCalendar(termId),
    getCourseTerm(termId),
  ]);
  if (!term) notFound();

  const canEdit = can(user.role, "edit", "calendar_gantt", ctx);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">营销日历</h1>
        <p className="text-sm text-muted-foreground">
          甘特阶段视图与日级任务视图
        </p>
      </div>
      <CalendarEditor
        termId={termId}
        phases={calendar.phases}
        tasks={calendar.tasks}
        canEdit={canEdit}
        startDate={term.startDate}
        deadline={term.enrollmentDeadline}
      />
    </div>
  );
}
