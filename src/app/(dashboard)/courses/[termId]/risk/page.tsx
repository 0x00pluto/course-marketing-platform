import { getRiskCheckContents, getRiskChecks } from "@/actions/course.actions";
import { requireTermPageAccess } from "@/lib/permissions/term-access";
import { RiskEditor } from "@/components/materials/risk-editor";

export default async function RiskPage({
  params,
}: {
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  await requireTermPageAccess(termId, "risk_check");
  const [contents, checks] = await Promise.all([
    getRiskCheckContents(termId),
    getRiskChecks(termId),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">公域内容风控</h1>
        <p className="text-sm text-muted-foreground">
          发布前筛查抖音/小红书/视频号等内容
        </p>
      </div>
      <RiskEditor contents={contents} existingChecks={checks} />
    </div>
  );
}
