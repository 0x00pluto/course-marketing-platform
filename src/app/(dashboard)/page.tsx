import { auth } from "@/lib/auth";
import { getCourseTerms, getDayViewTasks } from "@/actions/course.actions";
import { format } from "date-fns";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  COURSE_TERM_STATUS_LABELS,
  type CourseTermStatus,
} from "@/lib/constants";
import { TodayTasksCard } from "@/components/dashboard/today-tasks-card";
import { GraduationCap, Calendar, CheckCircle2 } from "lucide-react";
import { getCourseListNav } from "@/lib/permissions/course-list-nav";
import { can } from "@/lib/permissions/matrix";

import type { UserRole } from "@/lib/constants";

export default async function DashboardPage() {
  const session = await auth();
  const user = session!.user;
  const role = user.role as UserRole;
  const courseListNav = getCourseListNav(role);
  const today = format(new Date(), "yyyy-MM-dd");

  const terms = can(role, "view", "course_term")
    ? await getCourseTerms()
    : courseListNav
      ? await getCourseTerms({ myOnly: true })
      : [];
  const todayTasks = await getDayViewTasks(today);

  const pendingTasks = todayTasks.filter((t) => t.status === "pending");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          你好，{user.name}
        </h1>
        <p className="text-muted-foreground">
          今天是 {today}，以下是您的工作概览
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>在推课程</CardDescription>
            <CardTitle className="text-3xl">{terms.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <GraduationCap className="size-4 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>今日任务</CardDescription>
            <CardTitle className="text-3xl">{todayTasks.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <Calendar className="size-4 text-muted-foreground" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>待完成</CardDescription>
            <CardTitle className="text-3xl text-amber-600">
              {pendingTasks.length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CheckCircle2 className="size-4 text-muted-foreground" />
          </CardContent>
        </Card>
      </div>

      {todayTasks.length > 0 && <TodayTasksCard tasks={todayTasks} />}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">最近课程</CardTitle>
            <CardDescription>快速进入课程详情</CardDescription>
          </div>
          {courseListNav && (
            <Button variant="outline" size="sm" asChild>
              <Link href={courseListNav.href}>查看全部</Link>
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-2">
          {terms.slice(0, 5).map((term) => (
            <Link
              key={term.id}
              href={`/courses/${term.id}`}
              className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
            >
              <div>
                <p className="text-sm font-medium">{term.termLabel}</p>
                <p className="text-xs text-muted-foreground">
                  开课 {term.startDate}
                </p>
              </div>
              <Badge variant="outline">
                {COURSE_TERM_STATUS_LABELS[term.status as CourseTermStatus]}
              </Badge>
            </Link>
          ))}
          {terms.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {courseListNav
                ? "暂无相关课程"
                : "暂无课程数据"}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
