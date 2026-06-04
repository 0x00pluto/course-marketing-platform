import { notFound } from "next/navigation";
import { getPersonas } from "@/actions/course.actions";
import { auth } from "@/lib/auth";
import { can } from "@/lib/permissions/matrix";
import { PersonasEditor } from "@/components/materials/personas-editor";

export default async function PersonasPage() {
  const session = await auth();
  if (!can(session!.user.role, "view", "persona")) notFound();

  const personas = await getPersonas(session!.user.id);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">人设管理</h1>
        <p className="text-sm text-muted-foreground">
          配置官方/私人账号人设，用于私域话术生成
        </p>
      </div>
      <PersonasEditor
        personas={personas}
        canEdit={can(session!.user.role, "edit", "persona")}
      />
    </div>
  );
}
