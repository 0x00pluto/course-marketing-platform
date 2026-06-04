import { notFound } from "next/navigation";
import { getKnowledgeEntries } from "@/actions/course.actions";
import { auth } from "@/lib/auth";
import { can } from "@/lib/permissions/matrix";
import { KnowledgeEditor } from "@/components/materials/knowledge-editor";

export default async function KnowledgePage() {
  const session = await auth();
  if (!can(session!.user.role, "view", "knowledge")) notFound();

  const entries = await getKnowledgeEntries();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">运营知识库</h1>
        <p className="text-sm text-muted-foreground">
          维护场景痛点与营销经验，供 AI 生成引用
        </p>
      </div>
      <KnowledgeEditor
        entries={entries}
        canEdit={can(session!.user.role, "edit", "knowledge")}
      />
    </div>
  );
}
