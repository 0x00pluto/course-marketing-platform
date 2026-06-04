import { notFound } from "next/navigation";
import { getPromptTemplates } from "@/actions/course.actions";
import { auth } from "@/lib/auth";
import { can } from "@/lib/permissions/matrix";
import { PromptTemplateEditor } from "@/components/materials/prompt-template-editor";

export default async function PromptTemplatesPage() {
  const session = await auth();
  if (!can(session!.user.role, "view", "prompt_template")) notFound();

  const templates = await getPromptTemplates();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">提示词模板管理</h1>
        <p className="text-sm text-muted-foreground">
          运营维护固定模板，影响后续 AI 生成
        </p>
      </div>
      <PromptTemplateEditor
        templates={templates}
        canEdit={can(session!.user.role, "edit", "prompt_template")}
      />
    </div>
  );
}
