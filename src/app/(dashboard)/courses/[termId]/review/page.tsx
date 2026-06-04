import {
  getEffectRatings,
  getClosureReport,
  getReviewOptions,
} from "@/actions/course.actions";
import { can } from "@/lib/permissions/matrix";
import { requireTermPageAccess } from "@/lib/permissions/term-access";
import { ReviewEditor } from "@/components/materials/review-editor";

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  const { user, ctx } = await requireTermPageAccess(termId, "effect_rating");
  const [ratings, report, options] = await Promise.all([
    getEffectRatings(termId),
    getClosureReport(termId),
    getReviewOptions(termId),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">复盘与结项</h1>
        <p className="text-sm text-muted-foreground">
          效果回填、结项报告生成
        </p>
      </div>
      <ReviewEditor
        termId={termId}
        ratings={ratings}
        report={report}
        personas={options.personas}
        materials={options.materials}
        canRate={can(user.role, "create", "effect_rating", ctx)}
        canReport={can(user.role, "view", "closure_report", ctx)}
      />
    </div>
  );
}
