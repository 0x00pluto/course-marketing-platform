import { getInCourseAssets } from "@/actions/course.actions";
import { can } from "@/lib/permissions/matrix";
import { requireTermPageAccess } from "@/lib/permissions/term-access";
import { InCourseEditor } from "@/components/materials/in-course-editor";

export default async function InCoursePage({
  params,
}: {
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  const { user, ctx } = await requireTermPageAccess(termId, "in_course_asset");
  const assets = await getInCourseAssets(termId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">课中素材采集</h1>
        <p className="text-sm text-muted-foreground">
          上传现场照片、学员故事，生成即时朋友圈文案
        </p>
      </div>
      <InCourseEditor
        termId={termId}
        assets={assets}
        canUpload={can(user.role, "create", "in_course_asset", ctx)}
      />
    </div>
  );
}
