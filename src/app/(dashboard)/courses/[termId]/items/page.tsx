import {
  getMaterialPlan,
  getCourseMaterial,
  getCourseTerm,
  getMaterialLibrary,
} from "@/actions/course.actions";
import { can } from "@/lib/permissions/matrix";
import { requireTermPageAccess } from "@/lib/permissions/term-access";
import { ItemsPageClient } from "@/components/materials/items-page-client";

export default async function ItemsPage({
  params,
}: {
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  const { user, ctx } = await requireTermPageAccess(termId, "material_plan");
  const [planData, materialData, term, library] = await Promise.all([
    getMaterialPlan(termId),
    getCourseMaterial(termId),
    getCourseTerm(termId),
    getMaterialLibrary(termId),
  ]);

  const audiences = JSON.parse(term?.targetAudiencesJson || "[]") as string[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">物料规划与生成</h1>
        <p className="text-sm text-muted-foreground">
          确认物料清单后分步生成文案、脚本与作图提示词
        </p>
      </div>
      <ItemsPageClient
        termId={termId}
        plan={planData.plan ?? null}
        items={planData.items}
        sellingPoints={materialData.sellingPoints}
        targetAudiences={audiences}
        library={library}
        canEdit={can(user.role, "edit", "material_plan", ctx)}
      />
    </div>
  );
}
