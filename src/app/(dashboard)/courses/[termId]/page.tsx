import { getCourseTerm } from "@/actions/course.actions";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireTermPageAccess } from "@/lib/permissions/term-access";
import { can } from "@/lib/permissions/matrix";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TermSettingsEditor } from "@/components/courses/term-settings-editor";
import {
  COURSE_CATEGORY_LABELS,
  COURSE_TERM_STATUS_LABELS,
  type CourseCategory,
  type CourseTermStatus,
} from "@/lib/constants";

export default async function CourseTermPage({
  params,
}: {
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  const { user } = await requireTermPageAccess(termId, "course_term");
  const term = await getCourseTerm(termId);
  if (!term) notFound();

  const canEditTerm =
    can(user.role, "edit", "course_term") ||
    (user.role === "course_owner" && term.ownerId === user.id);

  const modules = [
    { href: "materials", label: "基础素材", desc: "填写并确认课程基础营销信息" },
    { href: "calendar", label: "营销日历", desc: "规划营销阶段与每日任务" },
    { href: "items", label: "物料生成", desc: "规划并生成宣传物料" },
    { href: "private-copy", label: "私域话术", desc: "生成朋友圈/私信文案" },
    { href: "risk", label: "公域风控", desc: "筛查公域发布内容" },
    { href: "in-course", label: "课中素材", desc: "上传课中采集素材" },
    { href: "publish", label: "发布记录", desc: "记录内容发布情况" },
    { href: "review", label: "复盘结项", desc: "效果回填与结项报告" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{term.termLabel}</h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge>{COURSE_CATEGORY_LABELS[term.category as CourseCategory]}</Badge>
            <Badge variant="outline">
              {COURSE_TERM_STATUS_LABELS[term.status as CourseTermStatus]}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>开课时间</CardDescription>
            <CardTitle className="text-lg">{term.startDate}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>报名截止</CardDescription>
            <CardTitle className="text-lg">{term.enrollmentDeadline}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>目标用户</CardDescription>
            <CardContent className="p-0 pt-2">
              <TermSettingsEditor
                termId={termId}
                initialAudiences={JSON.parse(term.targetAudiencesJson || "[]")}
                canEdit={canEditTerm}
              />
            </CardContent>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {modules.map((m) => (
          <Link key={m.href} href={`/courses/${termId}/${m.href}`}>
            <Card className="h-full transition-colors hover:bg-muted/50">
              <CardHeader>
                <CardTitle className="text-base">{m.label}</CardTitle>
                <CardDescription>{m.desc}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
