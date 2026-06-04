import { eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { promptTemplates } from "@/db/schema";

export function fillPromptTemplate(
  template: string,
  vars: Record<string, string | undefined>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? `{${key}}`);
}

export async function findPromptTemplate(
  category: string,
  materialType?: string,
): Promise<string | undefined> {
  const templates = await db.query.promptTemplates.findMany({
    orderBy: [desc(promptTemplates.updatedAt)],
  });

  const match = templates.find(
    (t) =>
      t.category === category &&
      (!materialType || !t.materialType || t.materialType === materialType),
  );

  return match?.templateText;
}

export function buildTemplateVars(ctx: {
  courseName?: string | null;
  courseCategory?: string;
  sellingPoints?: string[];
  targetAudience?: string;
  channel?: string;
}): Record<string, string> {
  return {
    course_name: ctx.courseName || "",
    course_category: ctx.courseCategory || "",
    selling_points: (ctx.sellingPoints || []).join("、"),
    target_audience: ctx.targetAudience || "",
    channel: ctx.channel || "",
  };
}
