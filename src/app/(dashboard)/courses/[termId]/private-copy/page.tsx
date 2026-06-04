import { getPosterLibrary, getPersonas } from "@/actions/course.actions";
import { requireTermPageAccess } from "@/lib/permissions/term-access";
import { PrivateCopyEditor } from "@/components/materials/private-copy-editor";

export default async function PrivateCopyPage({
  params,
}: {
  params: Promise<{ termId: string }>;
}) {
  const { termId } = await params;
  const { user } = await requireTermPageAccess(termId, "private_copy");
  const [posters, personas] = await Promise.all([
    getPosterLibrary(termId),
    getPersonas(user.id),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">私域营销话术</h1>
        <p className="text-sm text-muted-foreground">
          基于海报与人设生成朋友圈/私信文案
        </p>
      </div>
      <PrivateCopyEditor termId={termId} personas={personas} posters={posters} />
    </div>
  );
}
