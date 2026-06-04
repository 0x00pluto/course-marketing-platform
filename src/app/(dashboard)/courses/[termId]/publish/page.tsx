import { getPublishRecords } from "@/actions/course.actions";
import { can } from "@/lib/permissions/matrix";
import { requireTermPageAccess } from "@/lib/permissions/term-access";
import { PublishEditor } from "@/components/materials/publish-editor";

export default async function PublishPage({
  params,
}: {
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  const { user, ctx } = await requireTermPageAccess(termId, "publish_record");
  const records = await getPublishRecords(termId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">内容发布记录</h1>
        <p className="text-sm text-muted-foreground">
          标记日历任务完成，登记计划外发布内容
        </p>
      </div>
      <PublishEditor
        termId={termId}
        records={records}
        canCreate={can(user.role, "create", "publish_record", ctx)}
      />
    </div>
  );
}
