import { auth } from "@/lib/auth";
import { getCourseMaterial } from "@/actions/course.actions";
import { can } from "@/lib/permissions/matrix";
import { requireTermPageAccess } from "@/lib/permissions/term-access";
import { MaterialsEditor } from "@/components/courses/materials-editor";

export default async function MaterialsPage({
  params,
}: {
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  const { user, ctx } = await requireTermPageAccess(termId, "course_material");
  const data = await getCourseMaterial(termId);
  const canEdit = can(user.role, "edit", "course_material", ctx);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">课程基础素材</h1>
        <p className="text-sm text-muted-foreground">
          填写结构化模板，AI 提取后可确认定稿
        </p>
      </div>
      <MaterialsEditor
        termId={termId}
        data={{ ...data, material: data.material ?? null }}
        canEdit={canEdit}
      />
    </div>
  );
}
