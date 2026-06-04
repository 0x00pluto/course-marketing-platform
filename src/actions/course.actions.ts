"use server";

import { v4 as uuidv4 } from "uuid";
import { eq, and, desc, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  courseTerms,
  courseMaterials,
  materialFieldConfidence,
  sellingPoints,
  marketingPhases,
  calendarTasks,
  materialPlans,
  materialPlanItems,
  generatedContents,
  privateCopySessions,
  riskChecks,
  inCourseAssets,
  publishRecords,
  effectRatings,
  closureReports,
  knowledgeEntries,
  promptTemplates,
  personas,
  courseTermAssignments,
  users,
  riskRules,
} from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { can } from "@/lib/permissions/matrix";
import { getAIProvider } from "@/lib/ai";
import type { RiskViolation } from "@/lib/ai/types";
import {
  buildTemplateVars,
  fillPromptTemplate,
  findPromptTemplate,
} from "@/lib/ai/prompt-template-utils";
import { saveUpload } from "@/lib/storage";
import {
  suggestPhases,
  generateDailyTasks,
} from "@/lib/services/calendar.service";
import {
  DEFAULT_MATERIAL_COUNTS,
  MATERIAL_TYPES,
  type CourseCategory,
  type UserRole,
} from "@/lib/constants";
import { getCurrentMarketingPhaseLabel } from "@/lib/services/marketing-phase.service";
import { readSupplementFileText } from "@/lib/services/supplement-file.service";
import bcrypt from "bcryptjs";
import { format } from "date-fns";

const now = () => new Date().toISOString();

async function getTermContext(termId: string, userId: string, role: UserRole) {
  const term = await db.query.courseTerms.findFirst({
    where: eq(courseTerms.id, termId),
  });
  if (!term) throw new Error("课程期数不存在");

  const assignment = await db.query.courseTermAssignments.findFirst({
    where: and(
      eq(courseTermAssignments.courseTermId, termId),
      eq(courseTermAssignments.userId, userId),
    ),
  });

  return {
    term,
    ctx: {
      isOwner: term.ownerId === userId,
      isAssignedMarketer: term.marketerId === userId,
      isAssignedSales: !!assignment,
    },
  };
}

// ─── Course Terms ───

export async function getCourseTerms(filters?: {
  category?: string;
  status?: string;
  myOnly?: boolean;
}) {
  const user = await requireAuth();
  let terms = await db.query.courseTerms.findMany({
    orderBy: [desc(courseTerms.createdAt)],
  });

  if (filters?.category) {
    terms = terms.filter((t) => t.category === filters.category);
  }
  if (filters?.status) {
    terms = terms.filter((t) => t.status === filters.status);
  }
  if (filters?.myOnly) {
    const assignments = await db.query.courseTermAssignments.findMany({
      where: eq(courseTermAssignments.userId, user.id),
    });
    const assignedIds = new Set(assignments.map((a) => a.courseTermId));
    terms = terms.filter(
      (t) =>
        t.marketerId === user.id ||
        t.ownerId === user.id ||
        assignedIds.has(t.id),
    );
  } else if (user.role === "sales") {
    const assignments = await db.query.courseTermAssignments.findMany({
      where: eq(courseTermAssignments.userId, user.id),
    });
    const ids = new Set(assignments.map((a) => a.courseTermId));
    terms = terms.filter((t) => ids.has(t.id));
  }

  return terms;
}

export async function getCourseTermsWithPhases(filters?: {
  category?: string;
  status?: string;
  myOnly?: boolean;
}) {
  const terms = await getCourseTerms(filters);
  const today = format(new Date(), "yyyy-MM-dd");

  return Promise.all(
    terms.map(async (term) => {
      const phases = await db.query.marketingPhases.findMany({
        where: eq(marketingPhases.courseTermId, term.id),
      });
      return {
        ...term,
        currentPhaseLabel: getCurrentMarketingPhaseLabel(phases, today),
      };
    }),
  );
}

export async function getCourseTerm(termId: string) {
  await requireAuth();
  return db.query.courseTerms.findFirst({
    where: eq(courseTerms.id, termId),
  });
}

export async function getUsers() {
  await requireAuth();
  return db.query.users.findMany();
}

export async function createCourseTerm(data: {
  category: string;
  termLabel: string;
  startDate: string;
  enrollmentDeadline: string;
  marketerId?: string;
  workAccountUserId?: string;
  targetAudiences: string[];
  salesUserIds?: string[];
}) {
  const user = await requireAuth();
  if (!can(user.role, "create", "course_term")) throw new Error("无权限");

  const id = uuidv4();
  const ts = now();
  await db.insert(courseTerms).values({
    id,
    category: data.category,
    termLabel: data.termLabel,
    startDate: data.startDate,
    enrollmentDeadline: data.enrollmentDeadline,
    status: "pending_material",
    ownerId: user.id,
    marketerId: data.marketerId || null,
    workAccountUserId: data.workAccountUserId || null,
    targetAudiencesJson: JSON.stringify(data.targetAudiences),
    createdAt: ts,
    updatedAt: ts,
  });

  if (data.salesUserIds?.length) {
    for (const uid of data.salesUserIds) {
      await db.insert(courseTermAssignments).values({
        id: uuidv4(),
        courseTermId: id,
        userId: uid,
        createdAt: ts,
      });
    }
  }

  revalidatePath("/courses");
  return id;
}

export async function updateCourseTerm(
  termId: string,
  data: Partial<{
    marketerId: string;
    workAccountUserId: string;
    targetAudiences: string[];
    status: string;
  }>,
) {
  const user = await requireAuth();
  if (!can(user.role, "edit", "course_term")) throw new Error("无权限");

  const update: Record<string, unknown> = { updatedAt: now() };
  if (data.marketerId) update.marketerId = data.marketerId;
  if (data.workAccountUserId) update.workAccountUserId = data.workAccountUserId;
  if (data.targetAudiences)
    update.targetAudiencesJson = JSON.stringify(data.targetAudiences);
  if (data.status) update.status = data.status;

  await db.update(courseTerms).set(update).where(eq(courseTerms.id, termId));
  revalidatePath(`/courses/${termId}`);
  revalidatePath("/courses");
}

export async function getCourseMaterial(termId: string) {
  await requireAuth();
  const material = await db.query.courseMaterials.findFirst({
    where: eq(courseMaterials.courseTermId, termId),
  });
  const confidences = material
    ? await db.query.materialFieldConfidence.findMany({
        where: eq(materialFieldConfidence.courseMaterialId, material.id),
      })
    : [];
  const points = await db.query.sellingPoints.findMany({
    where: eq(sellingPoints.courseTermId, termId),
    orderBy: [sellingPoints.sortOrder],
  });
  return { material, confidences, sellingPoints: points };
}

export async function saveCourseMaterial(
  termId: string,
  data: Record<string, string | undefined>,
  supplementText?: string,
) {
  const user = await requireAuth();
  const { ctx } = await getTermContext(termId, user.id, user.role);
  if (!can(user.role, "edit", "course_material", ctx)) throw new Error("无权限");

  const existing = await db.query.courseMaterials.findFirst({
    where: eq(courseMaterials.courseTermId, termId),
  });
  const ts = now();
  const values = {
    courseName: data.courseName,
    coursePrice: data.coursePrice,
    courseOutline: data.courseOutline,
    teacherIntro: data.teacherIntro,
    courseHighlights: data.courseHighlights,
    targetStudents: data.targetStudents,
    supplementText,
    updatedAt: ts,
  };

  let materialId: string;
  if (existing) {
    materialId = existing.id;
    await db
      .update(courseMaterials)
      .set(values)
      .where(eq(courseMaterials.id, existing.id));
  } else {
    materialId = uuidv4();
    await db.insert(courseMaterials).values({
      id: materialId,
      courseTermId: termId,
      ...values,
      confirmed: false,
      createdAt: ts,
    });
  }

  await db
    .update(courseTerms)
    .set({ status: "material_submitted", updatedAt: ts })
    .where(eq(courseTerms.id, termId));

  revalidatePath(`/courses/${termId}/materials`);
  return materialId;
}

export async function runAIExtraction(termId: string) {
  const user = await requireAuth();
  const { ctx } = await getTermContext(termId, user.id, user.role);
  if (!can(user.role, "edit", "course_material", ctx)) throw new Error("无权限");

  const material = await db.query.courseMaterials.findFirst({
    where: eq(courseMaterials.courseTermId, termId),
  });
  if (!material) throw new Error("请先填写素材");

  const ai = getAIProvider();
  const fields = {
    courseName: material.courseName ?? undefined,
    coursePrice: material.coursePrice ?? undefined,
    courseOutline: material.courseOutline ?? undefined,
    teacherIntro: material.teacherIntro ?? undefined,
    courseHighlights: material.courseHighlights ?? undefined,
    targetStudents: material.targetStudents ?? undefined,
  };
  const fileSupplement = await readSupplementFileText(material.supplementFilePath);
  const supplement = [material.supplementText, fileSupplement]
    .filter(Boolean)
    .join("\n\n");
  const extracted = await ai.extractStructured(
    fields,
    supplement || undefined,
  );

  await db
    .delete(materialFieldConfidence)
    .where(eq(materialFieldConfidence.courseMaterialId, material.id));

  for (const field of extracted) {
    if (field.fieldName === "supplementInsight") continue;
    await db.insert(materialFieldConfidence).values({
      id: uuidv4(),
      courseMaterialId: material.id,
      fieldName: field.fieldName,
      extractedValue: field.value,
      confidence: field.confidence,
    });
    await db
      .update(courseMaterials)
      .set({
        [field.fieldName]: field.value,
        updatedAt: now(),
      })
      .where(eq(courseMaterials.id, material.id));
  }

  revalidatePath(`/courses/${termId}/materials`);
  return extracted;
}

export async function confirmCourseMaterial(termId: string) {
  const user = await requireAuth();
  const { ctx } = await getTermContext(termId, user.id, user.role);
  if (!can(user.role, "edit", "course_material", ctx)) throw new Error("无权限");

  const ts = now();
  await db
    .update(courseMaterials)
    .set({ confirmed: true, confirmedAt: ts, updatedAt: ts })
    .where(eq(courseMaterials.courseTermId, termId));
  await db
    .update(courseTerms)
    .set({ status: "material_confirmed", updatedAt: ts })
    .where(eq(courseTerms.id, termId));

  revalidatePath(`/courses/${termId}/materials`);
}

export async function runSellingPointExtraction(termId: string) {
  const user = await requireAuth();
  const { term, ctx } = await getTermContext(termId, user.id, user.role);
  if (!can(user.role, "edit", "selling_points", ctx)) throw new Error("无权限");

  const material = await db.query.courseMaterials.findFirst({
    where: eq(courseMaterials.courseTermId, termId),
  });

  const ai = getAIProvider();
  const results = await ai.extractSellingPoints(
    material?.courseName || term.termLabel,
    term.category,
    {
      courseOutline: material?.courseOutline ?? undefined,
      teacherIntro: material?.teacherIntro ?? undefined,
    },
  );

  await db.delete(sellingPoints).where(eq(sellingPoints.courseTermId, termId));

  for (let i = 0; i < results.length; i++) {
    await db.insert(sellingPoints).values({
      id: uuidv4(),
      courseTermId: termId,
      content: results[i].content,
      confidence: results[i].confidence,
      sortOrder: i,
      confirmed: false,
      createdAt: now(),
    });
  }

  revalidatePath(`/courses/${termId}/materials`);
  return results;
}

export async function confirmSellingPoints(
  termId: string,
  points: Array<{ id?: string; content: string }>,
) {
  const user = await requireAuth();
  const { ctx } = await getTermContext(termId, user.id, user.role);
  if (!can(user.role, "edit", "selling_points", ctx)) throw new Error("无权限");

  await db.delete(sellingPoints).where(eq(sellingPoints.courseTermId, termId));
  for (let i = 0; i < points.length; i++) {
    await db.insert(sellingPoints).values({
      id: points[i].id || uuidv4(),
      courseTermId: termId,
      content: points[i].content,
      confidence: "high",
      sortOrder: i,
      confirmed: true,
      createdAt: now(),
    });
  }
  revalidatePath(`/courses/${termId}/materials`);
}

// ─── Calendar ───

export async function getMarketingCalendar(termId: string) {
  await requireAuth();
  const phases = await db.query.marketingPhases.findMany({
    where: eq(marketingPhases.courseTermId, termId),
  });
  const tasks = await db.query.calendarTasks.findMany({
    where: eq(calendarTasks.courseTermId, termId),
    orderBy: [calendarTasks.taskDate],
  });
  return { phases, tasks };
}

export async function suggestMarketingPhases(termId: string) {
  const user = await requireAuth();
  const term = await db.query.courseTerms.findFirst({
    where: eq(courseTerms.id, termId),
  });
  if (!term) throw new Error("课程不存在");
  return suggestPhases(term.enrollmentDeadline, term.startDate);
}

export async function saveAndPublishCalendar(
  termId: string,
  phases: Array<{ phaseType: string; startDate: string; endDate: string }>,
) {
  const user = await requireAuth();
  const { term, ctx } = await getTermContext(termId, user.id, user.role);
  if (!can(user.role, "edit", "calendar_gantt", ctx)) throw new Error("无权限");

  await db
    .delete(marketingPhases)
    .where(eq(marketingPhases.courseTermId, termId));
  await db
    .delete(calendarTasks)
    .where(eq(calendarTasks.courseTermId, termId));

  for (const phase of phases) {
    await db.insert(marketingPhases).values({
      id: uuidv4(),
      courseTermId: termId,
      phaseType: phase.phaseType,
      startDate: phase.startDate,
      endDate: phase.endDate,
      confirmed: true,
    });
  }

  const dailyTasks = generateDailyTasks(phases, term.termLabel);
  const ts = now();
  for (const task of dailyTasks) {
    await db.insert(calendarTasks).values({
      id: uuidv4(),
      courseTermId: termId,
      taskDate: task.taskDate,
      taskType: task.taskType,
      title: task.title,
      description: task.description,
      status: "pending",
      createdAt: ts,
    });
  }

  await db
    .update(courseTerms)
    .set({ status: "calendar_published", updatedAt: ts })
    .where(eq(courseTerms.id, termId));

  revalidatePath(`/courses/${termId}/calendar`);
}

export async function getDayViewTasks(
  date: string,
  options?: { termId?: string },
) {
  const user = await requireAuth();
  let terms = await db.query.courseTerms.findMany();

  if (user.role === "marketer") {
    terms = terms.filter((t) => t.marketerId === user.id);
  } else if (user.role === "sales") {
    const assignments = await db.query.courseTermAssignments.findMany({
      where: eq(courseTermAssignments.userId, user.id),
    });
    const ids = new Set(assignments.map((a) => a.courseTermId));
    terms = terms.filter((t) => ids.has(t.id));
  } else if (user.role === "course_owner") {
    terms = terms.filter((t) => t.ownerId === user.id);
  }

  if (options?.termId) {
    terms = terms.filter((t) => t.id === options.termId);
  }

  const termIds = terms.map((t) => t.id);
  if (termIds.length === 0) return [];

  const allTasks = await db.query.calendarTasks.findMany({
    where: eq(calendarTasks.taskDate, date),
  });

  return allTasks
    .filter((t) => termIds.includes(t.courseTermId))
    .map((t) => ({
      ...t,
      term: terms.find((term) => term.id === t.courseTermId),
    }));
}

export async function updateTaskStatus(taskId: string, status: string) {
  const user = await requireAuth();
  if (!can(user.role, "edit", "calendar_day")) throw new Error("无权限");

  await db
    .update(calendarTasks)
    .set({ status })
    .where(eq(calendarTasks.id, taskId));
  revalidatePath("/");
}

// ─── Material Plans ───

export async function getMaterialPlan(termId: string) {
  await requireAuth();
  const plan = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.courseTermId, termId),
  });
  const items = plan
    ? await db.query.materialPlanItems.findMany({
        where: eq(materialPlanItems.planId, plan.id),
        orderBy: [materialPlanItems.sortOrder],
      })
    : [];
  return { plan, items };
}

export async function createMaterialPlan(termId: string) {
  const user = await requireAuth();
  const term = await db.query.courseTerms.findFirst({
    where: eq(courseTerms.id, termId),
  });
  if (!term) throw new Error("课程不存在");

  const defaults =
    DEFAULT_MATERIAL_COUNTS[term.category as CourseCategory] ||
    DEFAULT_MATERIAL_COUNTS.bootcamp;

  const existing = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.courseTermId, termId),
  });
  if (existing) return existing.id;

  const planId = uuidv4();
  const ts = now();
  await db.insert(materialPlans).values({
    id: planId,
    courseTermId: termId,
    createdAt: ts,
  });

  let order = 0;
  for (const [type, qty] of Object.entries(defaults)) {
    for (let i = 0; i < qty; i++) {
      await db.insert(materialPlanItems).values({
        id: uuidv4(),
        planId,
        materialType: type,
        quantity: 1,
        status: "pending",
        sortOrder: order++,
      });
    }
  }

  revalidatePath(`/courses/${termId}/items`);
  return planId;
}

export async function confirmMaterialPlan(termId: string) {
  const user = await requireAuth();
  if (!can(user.role, "edit", "material_plan")) throw new Error("无权限");

  await db
    .update(materialPlans)
    .set({ confirmedAt: now() })
    .where(eq(materialPlans.courseTermId, termId));
  revalidatePath(`/courses/${termId}/items`);
}

async function assertPlanEditable(termId: string) {
  const plan = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.courseTermId, termId),
  });
  if (!plan) throw new Error("请先生成物料清单");
  if (plan.confirmedAt) throw new Error("清单已确认，无法修改");
  return plan;
}

export async function addMaterialPlanItem(termId: string, materialType: string) {
  const user = await requireAuth();
  if (!can(user.role, "edit", "material_plan")) throw new Error("无权限");
  if (!MATERIAL_TYPES.includes(materialType as (typeof MATERIAL_TYPES)[number])) {
    throw new Error("无效的物料类型");
  }

  const plan = await assertPlanEditable(termId);
  const items = await db.query.materialPlanItems.findMany({
    where: eq(materialPlanItems.planId, plan.id),
  });
  const maxOrder = items.reduce((max, i) => Math.max(max, i.sortOrder), -1);

  await db.insert(materialPlanItems).values({
    id: uuidv4(),
    planId: plan.id,
    materialType,
    quantity: 1,
    status: "pending",
    sortOrder: maxOrder + 1,
  });

  revalidatePath(`/courses/${termId}/items`);
}

export async function removeMaterialPlanItem(itemId: string) {
  const user = await requireAuth();
  if (!can(user.role, "edit", "material_plan")) throw new Error("无权限");

  const item = await db.query.materialPlanItems.findFirst({
    where: eq(materialPlanItems.id, itemId),
  });
  if (!item) throw new Error("物料项不存在");

  const plan = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.id, item.planId),
  });
  if (!plan?.confirmedAt) {
    await db.delete(materialPlanItems).where(eq(materialPlanItems.id, itemId));
    revalidatePath(`/courses/${plan!.courseTermId}/items`);
    return;
  }
  throw new Error("清单已确认，无法删除");
}

export async function getGeneratedContents(planItemId: string) {
  await requireAuth();
  return db.query.generatedContents.findMany({
    where: eq(generatedContents.planItemId, planItemId),
    orderBy: [desc(generatedContents.createdAt)],
  });
}

export async function generateMaterialContent(
  planItemId: string,
  step: string,
  options?: {
    channel?: string;
    sellingPointIds?: string[];
    userNote?: string;
    audience?: string;
    previousContent?: string;
    discussionNotes?: string[];
  },
) {
  const user = await requireAuth();
  if (!can(user.role, "edit", "material_plan")) throw new Error("无权限");

  const item = await db.query.materialPlanItems.findFirst({
    where: eq(materialPlanItems.id, planItemId),
  });
  if (!item) throw new Error("物料项不存在");

  const plan = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.id, item.planId),
  });
  if (!plan) throw new Error("物料规划不存在");

  const { ctx } = await getTermContext(plan.courseTermId, user.id, user.role);
  if (!can(user.role, "edit", "material_plan", ctx)) throw new Error("无权限");

  const term = await db.query.courseTerms.findFirst({
    where: eq(courseTerms.id, plan.courseTermId),
  });
  const material = term
    ? await db.query.courseMaterials.findFirst({
        where: eq(courseMaterials.courseTermId, term.id),
      })
    : null;
  const points = term
    ? await db.query.sellingPoints.findMany({
        where: eq(sellingPoints.courseTermId, term.id),
      })
    : [];

  const selectedPoints = options?.sellingPointIds?.length
    ? points.filter((p) => options.sellingPointIds!.includes(p.id))
    : points.filter((p) => p.confirmed);

  const knowledge = await db.query.knowledgeEntries.findMany({ limit: 2 });
  const ai = getAIProvider();

  const audiences = term?.targetAudiencesJson
    ? (JSON.parse(term.targetAudiencesJson) as string[])
    : [];
  const templateVars = buildTemplateVars({
    courseName: material?.courseName || term?.termLabel,
    courseCategory: term?.category,
    sellingPoints: selectedPoints.map((p) => p.content),
    targetAudience: options?.audience || audiences[0],
    channel: options?.channel,
  });

  const discussionText = options?.discussionNotes?.length
    ? options.discussionNotes.join("\n")
    : "";
  const combinedNote = [
    options?.previousContent
      ? `上次生成结果：\n${options.previousContent}`
      : "",
    discussionText ? `讨论记录：\n${discussionText}` : "",
    options?.userNote,
  ]
    .filter(Boolean)
    .join("\n\n");

  const aiCtx = {
    courseName: material?.courseName || term?.termLabel,
    sellingPoints: selectedPoints.map((p) => p.content),
    channel: options?.channel,
    userNote: combinedNote || options?.userNote,
    audience: options?.audience || audiences[0],
    painPoints: knowledge[0]?.painPoints,
    templateVars,
  };

  let contentJson: Record<string, string> = {};
  let promptText: string | undefined;

  if (step === "scene_pain") {
    const result = await ai.expandScenePain(
      options?.audience || audiences[0] || "career_transition",
      term?.category || "bootcamp",
      knowledge[0]?.experience,
    );
    contentJson = { painPoints: result.painPoints, suggestions: result.suggestions };
  } else if (step === "poster_copy") {
    const result = await ai.generatePosterCopy(aiCtx);
    contentJson = result.content;
  } else if (step === "image_prompt") {
    const template = await findPromptTemplate("poster", "poster");
    if (template) {
      promptText = fillPromptTemplate(template, templateVars);
    } else {
      promptText = await ai.generateImagePrompt(aiCtx);
    }
    contentJson = { prompt: promptText ?? "" };
  } else if (step === "moments_copy") {
    const result = await ai.generateMomentsCopy(aiCtx);
    contentJson = result.content;
  } else if (step === "video_script") {
    const template = await findPromptTemplate("video", "video");
    if (template) {
      contentJson = {
        title: `${material?.courseName || term?.termLabel} 短视频脚本`,
        fullScript: fillPromptTemplate(template, templateVars),
      };
      promptText = contentJson.fullScript;
    } else {
      const result = await ai.generateVideoScript(aiCtx);
      contentJson = result.content;
    }
  }

  const ts = now();
  const id = uuidv4();
  await db.insert(generatedContents).values({
    id,
    planItemId,
    step,
    channel: options?.channel || null,
    contentJson: JSON.stringify(contentJson),
    promptText: promptText || null,
    selectedSellingPointIds: JSON.stringify(options?.sellingPointIds || []),
    createdAt: ts,
    updatedAt: ts,
  });

  await db
    .update(materialPlanItems)
    .set({ status: "generated" })
    .where(eq(materialPlanItems.id, planItemId));

  revalidatePath(`/courses/${term?.id}/items`);
  return { id, contentJson, promptText };
}

export async function getPosterLibrary(termId: string) {
  await requireAuth();
  const plan = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.courseTermId, termId),
  });
  if (!plan) return [];

  const items = await db.query.materialPlanItems.findMany({
    where: and(
      eq(materialPlanItems.planId, plan.id),
      eq(materialPlanItems.materialType, "poster"),
    ),
  });

  const results = [];
  for (const item of items) {
    const contents = await db.query.generatedContents.findMany({
      where: and(
        eq(generatedContents.planItemId, item.id),
        eq(generatedContents.step, "poster_copy"),
      ),
    });
    for (const c of contents) {
      results.push({ ...c, planItemId: item.id });
    }
  }
  return results;
}

export async function getMaterialLibrary(termId: string) {
  await requireAuth();
  const plan = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.courseTermId, termId),
  });
  if (!plan) return [];

  const items = await db.query.materialPlanItems.findMany({
    where: eq(materialPlanItems.planId, plan.id),
  });

  const library: Array<{
    id: string;
    step: string;
    materialType: string;
    contentJson: string;
    promptText: string | null;
    previewText: string;
  }> = [];

  for (const item of items) {
    const contents = await db.query.generatedContents.findMany({
      where: eq(generatedContents.planItemId, item.id),
      orderBy: [desc(generatedContents.createdAt)],
    });
    const imagePrompt = contents.find((x) => x.step === "image_prompt");
    for (const c of contents) {
      const contentObj = JSON.parse(c.contentJson) as Record<string, string>;
      library.push({
        id: c.id,
        step: c.step,
        materialType: item.materialType,
        contentJson: c.contentJson,
        promptText:
          c.promptText ||
          (c.step === "poster_copy" ? imagePrompt?.promptText ?? null : null),
        previewText: Object.values(contentObj).join("\n"),
      });
    }
  }

  return library;
}

// ─── Private Copy ───

export async function generatePrivateCopy(data: {
  termId: string;
  personaId: string;
  posterContentId?: string;
  imagePath?: string;
  scopeNote?: string;
  copyType?: string;
}) {
  const user = await requireAuth();
  const { ctx } = await getTermContext(data.termId, user.id, user.role);
  if (!can(user.role, "create", "private_copy", ctx)) throw new Error("无权限");

  const persona = await db.query.personas.findFirst({
    where: eq(personas.id, data.personaId),
  });
  const term = await db.query.courseTerms.findFirst({
    where: eq(courseTerms.id, data.termId),
  });
  const material = await db.query.courseMaterials.findFirst({
    where: eq(courseMaterials.courseTermId, data.termId),
  });

  let posterText = "";
  if (data.posterContentId) {
    const poster = await db.query.generatedContents.findFirst({
      where: eq(generatedContents.id, data.posterContentId),
    });
    if (poster) {
      const content = JSON.parse(poster.contentJson);
      posterText = Object.values(content).join(" ");
    }
  }

  const ai = getAIProvider();
  const result = await ai.generatePrivateCopy({
    courseName: material?.courseName || term?.termLabel,
    accountType: persona?.accountType,
    posterText,
    scopeNote: data.scopeNote,
    copyType: data.copyType || "moments",
    imagePath: data.imagePath,
  });

  const id = uuidv4();
  await db.insert(privateCopySessions).values({
    id,
    courseTermId: data.termId,
    userId: user.id,
    personaId: data.personaId,
    posterContentId: data.posterContentId || null,
    imagePath: data.imagePath || null,
    scopeNote: data.scopeNote || null,
    copyType: data.copyType || "moments",
    outputsJson: JSON.stringify(result),
    createdAt: now(),
  });

  revalidatePath(`/courses/${data.termId}/private-copy`);
  return result;
}

export async function uploadPrivateCopyImage(
  termId: string,
  formData: FormData,
) {
  const user = await requireAuth();
  const { ctx } = await getTermContext(termId, user.id, user.role);
  if (!can(user.role, "create", "private_copy", ctx)) throw new Error("无权限");
  const file = formData.get("file");
  if (!(file instanceof File) || !file.size) throw new Error("请选择图片");

  const filePath = await saveUpload(file, `private-copy/${termId}`);
  return filePath;
}

// ─── Risk Check ───

export async function runRiskCheck(
  contentId: string,
  platform: string,
  contentOverride?: string,
) {
  const user = await requireAuth();
  if (!can(user.role, "create", "risk_check")) throw new Error("无权限");

  const content = await db.query.generatedContents.findFirst({
    where: eq(generatedContents.id, contentId),
  });
  if (!content) throw new Error("内容不存在");

  const text =
    contentOverride?.trim() ||
    Object.values(JSON.parse(content.contentJson) as Record<string, string>).join(
      "\n",
    );

  const rules = await db.query.riskRules.findMany();
  const ai = getAIProvider();
  const violations = await ai.checkRisk(
    text,
    platform,
    rules.map((r) => ({
      pattern: r.pattern,
      description: r.description,
      severity: r.severity,
      platform: r.platform,
    })),
  );

  const id = uuidv4();
  await db.insert(riskChecks).values({
    id,
    contentId,
    platform,
    violationsJson: JSON.stringify(violations),
    status: violations.some((v: RiskViolation) => v.severity === "error")
      ? "failed"
      : "passed",
    checkedAt: now(),
  });

  revalidatePath("/");
  return { violations, checkId: id };
}

export async function updateGeneratedContent(
  contentId: string,
  contentJson: Record<string, string>,
) {
  const user = await requireAuth();
  if (!can(user.role, "edit", "material_plan")) throw new Error("无权限");

  await db
    .update(generatedContents)
    .set({ contentJson: JSON.stringify(contentJson), updatedAt: now() })
    .where(eq(generatedContents.id, contentId));

  revalidatePath("/");
}

export async function markRiskCheckCorrected(checkId: string) {
  const user = await requireAuth();
  if (!can(user.role, "create", "risk_check")) throw new Error("无权限");

  await db
    .update(riskChecks)
    .set({ status: "corrected" })
    .where(eq(riskChecks.id, checkId));

  revalidatePath("/");
}

export async function getRiskChecks(termId: string) {
  await requireAuth();
  const plan = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.courseTermId, termId),
  });
  if (!plan) return [];

  const items = await db.query.materialPlanItems.findMany({
    where: eq(materialPlanItems.planId, plan.id),
  });
  const checks = [];
  for (const item of items) {
    const contents = await db.query.generatedContents.findMany({
      where: eq(generatedContents.planItemId, item.id),
    });
    for (const c of contents) {
      const itemChecks = await db.query.riskChecks.findMany({
        where: eq(riskChecks.contentId, c.id),
      });
      checks.push(...itemChecks.map((rc) => ({ ...rc, content: c })));
    }
  }
  return checks;
}

export async function getRiskCheckContents(termId: string) {
  await requireAuth();
  const plan = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.courseTermId, termId),
  });
  if (!plan) return [];
  const items = await db.query.materialPlanItems.findMany({
    where: eq(materialPlanItems.planId, plan.id),
  });
  const all = [];
  for (const item of items) {
    const contents = await db.query.generatedContents.findMany({
      where: eq(generatedContents.planItemId, item.id),
    });
    all.push(...contents.map((c) => ({ ...c, materialType: item.materialType })));
  }
  return all;
}

// ─── In-Course Assets ───

export async function uploadInCourseAsset(
  termId: string,
  formData: FormData,
) {
  const user = await requireAuth();
  if (!can(user.role, "create", "in_course_asset")) throw new Error("无权限");

  const file = formData.get("file") as File;
  const assetType = (formData.get("assetType") as string) || "photo";
  const caption = (formData.get("caption") as string) || "";

  const filePath = await saveUpload(file, termId);
  const id = uuidv4();
  await db.insert(inCourseAssets).values({
    id,
    courseTermId: termId,
    filePath,
    assetType,
    caption,
    uploadedById: user.id,
    createdAt: now(),
  });

  revalidatePath(`/courses/${termId}/in-course`);
  return id;
}

export async function getInCourseAssets(termId: string) {
  await requireAuth();
  return db.query.inCourseAssets.findMany({
    where: eq(inCourseAssets.courseTermId, termId),
    orderBy: [desc(inCourseAssets.createdAt)],
  });
}

export async function generateInCourseCopy(assetId: string) {
  const user = await requireAuth();
  const asset = await db.query.inCourseAssets.findFirst({
    where: eq(inCourseAssets.id, assetId),
  });
  if (!asset) throw new Error("素材不存在");

  const term = await db.query.courseTerms.findFirst({
    where: eq(courseTerms.id, asset.courseTermId),
  });

  const ai = getAIProvider();
  return ai.generateInCourseCopy({
    assetType: asset.assetType,
    caption: asset.caption,
    courseName: term?.termLabel,
  });
}

// ─── Publish Records ───

export async function getPublishRecords(termId?: string) {
  await requireAuth();
  if (termId) {
    return db.query.publishRecords.findMany({
      where: eq(publishRecords.courseTermId, termId),
      orderBy: [desc(publishRecords.publishedAt)],
    });
  }
  return db.query.publishRecords.findMany({
    orderBy: [desc(publishRecords.publishedAt)],
  });
}

export async function createPublishRecord(data: {
  termId: string;
  channel: string;
  contentType: string;
  contentSummary?: string;
  notes?: string;
  linkedTaskId?: string;
}) {
  const user = await requireAuth();
  if (!can(user.role, "create", "publish_record")) throw new Error("无权限");

  const id = uuidv4();
  const ts = now();
  await db.insert(publishRecords).values({
    id,
    courseTermId: data.termId,
    userId: user.id,
    channel: data.channel,
    contentType: data.contentType,
    contentSummary: data.contentSummary || null,
    notes: data.notes || null,
    linkedTaskId: data.linkedTaskId || null,
    publishedAt: ts,
    createdAt: ts,
  });

  if (data.linkedTaskId) {
    await db
      .update(calendarTasks)
      .set({ status: "done" })
      .where(eq(calendarTasks.id, data.linkedTaskId));
  }

  revalidatePath(`/courses/${data.termId}/publish`);
}

// ─── Review & Closure ───

export async function saveEffectRating(data: {
  termId: string;
  personaId?: string;
  materialContentId?: string;
  rating: string;
  notes?: string;
}) {
  const user = await requireAuth();
  if (!can(user.role, "create", "effect_rating")) throw new Error("无权限");

  await db.insert(effectRatings).values({
    id: uuidv4(),
    courseTermId: data.termId,
    personaId: data.personaId || null,
    materialContentId: data.materialContentId || null,
    rating: data.rating,
    notes: data.notes || null,
    ratedById: user.id,
    createdAt: now(),
  });

  revalidatePath(`/courses/${data.termId}/review`);
}

export async function getReviewOptions(termId: string) {
  const user = await requireAuth();
  const userPersonas = await db.query.personas.findMany({
    where: eq(personas.userId, user.id),
  });

  const plan = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.courseTermId, termId),
  });
  if (!plan) return { personas: userPersonas, materials: [] as Array<{ id: string; label: string }> };

  const items = await db.query.materialPlanItems.findMany({
    where: eq(materialPlanItems.planId, plan.id),
  });
  const materials: Array<{ id: string; label: string }> = [];

  for (const item of items) {
    const contents = await db.query.generatedContents.findMany({
      where: eq(generatedContents.planItemId, item.id),
      orderBy: [desc(generatedContents.createdAt)],
    });
    for (const c of contents) {
      materials.push({
        id: c.id,
        label: `${item.materialType} / ${c.step}`,
      });
    }
  }

  return { personas: userPersonas, materials };
}

export async function getEffectRatings(termId: string) {
  await requireAuth();
  const rows = await db.query.effectRatings.findMany({
    where: eq(effectRatings.courseTermId, termId),
    orderBy: [desc(effectRatings.createdAt)],
  });

  const personaMap = new Map<string, string>();
  const contentMap = new Map<string, string>();

  for (const r of rows) {
    if (r.personaId && !personaMap.has(r.personaId)) {
      const p = await db.query.personas.findFirst({
        where: eq(personas.id, r.personaId),
      });
      if (p) personaMap.set(r.personaId, p.name);
    }
    if (r.materialContentId && !contentMap.has(r.materialContentId)) {
      const c = await db.query.generatedContents.findFirst({
        where: eq(generatedContents.id, r.materialContentId),
      });
      if (c) contentMap.set(r.materialContentId, c.step);
    }
  }

  return rows.map((r) => ({
    ...r,
    personaName: r.personaId ? personaMap.get(r.personaId) : undefined,
    materialLabel: r.materialContentId
      ? contentMap.get(r.materialContentId)
      : undefined,
  }));
}

export async function generateClosureReport(termId: string) {
  const user = await requireAuth();
  if (!can(user.role, "view", "closure_report")) throw new Error("无权限");

  const term = await db.query.courseTerms.findFirst({
    where: eq(courseTerms.id, termId),
  });
  const material = await db.query.courseMaterials.findFirst({
    where: eq(courseMaterials.courseTermId, termId),
  });
  const publishes = await db.query.publishRecords.findMany({
    where: eq(publishRecords.courseTermId, termId),
  });
  const ratings = await db.query.effectRatings.findMany({
    where: eq(effectRatings.courseTermId, termId),
  });
  const plan = await db.query.materialPlans.findFirst({
    where: eq(materialPlans.courseTermId, termId),
  });

  const highCount = ratings.filter((r) => r.rating === "high").length;
  const report = {
    title: `${term?.termLabel} 营销结项报告`,
    generatedAt: now(),
    summary: {
      courseName: material?.courseName || term?.termLabel,
      totalPublishes: publishes.length,
      totalRatings: ratings.length,
      highEffectCount: highCount,
      highEffectRate:
        ratings.length > 0
          ? `${Math.round((highCount / ratings.length) * 100)}%`
          : "N/A",
    },
    insights: [
      highCount > 0
        ? `共有 ${highCount} 条高效果组合，建议运营更新对应提示词模板`
        : "暂无高效果数据，建议加强复盘回填",
      publishes.length > 5
        ? "发布频率良好，内容覆盖多个渠道"
        : "发布频率偏低，建议增加课后宣传",
      "私域话术建议继续使用「官方+私人」双人设策略",
    ],
    publishSummary: publishes.map((p) => ({
      channel: p.channel,
      type: p.contentType,
      date: p.publishedAt,
    })),
    ratingSummary: ratings.map((r) => ({
      rating: r.rating,
      notes: r.notes,
      personaId: r.personaId,
      materialContentId: r.materialContentId,
    })),
    materialPlanConfirmed: !!plan?.confirmedAt,
  };

  const existing = await db.query.closureReports.findFirst({
    where: eq(closureReports.courseTermId, termId),
  });

  if (existing) {
    await db
      .update(closureReports)
      .set({ reportJson: JSON.stringify(report), generatedAt: now() })
      .where(eq(closureReports.id, existing.id));
  } else {
    await db.insert(closureReports).values({
      id: uuidv4(),
      courseTermId: termId,
      reportJson: JSON.stringify(report),
      generatedAt: now(),
    });
  }

  await db
    .update(courseTerms)
    .set({ status: "closed", updatedAt: now() })
    .where(eq(courseTerms.id, termId));

  revalidatePath(`/courses/${termId}/review`);
  return report;
}

export async function getClosureReport(termId: string) {
  await requireAuth();
  const report = await db.query.closureReports.findFirst({
    where: eq(closureReports.courseTermId, termId),
  });
  return report ? JSON.parse(report.reportJson) : null;
}

// ─── Knowledge & Templates ───

export async function getKnowledgeEntries() {
  await requireAuth();
  return db.query.knowledgeEntries.findMany({
    orderBy: [desc(knowledgeEntries.updatedAt)],
  });
}

export async function saveKnowledgeEntry(data: {
  id?: string;
  title: string;
  scenario: string;
  painPoints: string;
  experience: string;
}) {
  const user = await requireAuth();
  if (!can(user.role, "edit", "knowledge")) throw new Error("无权限");

  const ts = now();
  if (data.id) {
    await db
      .update(knowledgeEntries)
      .set({
        title: data.title,
        scenario: data.scenario,
        painPoints: data.painPoints,
        experience: data.experience,
        updatedAt: ts,
      })
      .where(eq(knowledgeEntries.id, data.id));
  } else {
    await db.insert(knowledgeEntries).values({
      id: uuidv4(),
      ...data,
      createdById: user.id,
      createdAt: ts,
      updatedAt: ts,
    });
  }
  revalidatePath("/knowledge");
}

export async function deleteKnowledgeEntry(id: string) {
  const user = await requireAuth();
  if (!can(user.role, "delete", "knowledge")) throw new Error("无权限");
  await db.delete(knowledgeEntries).where(eq(knowledgeEntries.id, id));
  revalidatePath("/knowledge");
}

export async function getPromptTemplates() {
  await requireAuth();
  return db.query.promptTemplates.findMany({
    orderBy: [desc(promptTemplates.updatedAt)],
  });
}

export async function savePromptTemplate(data: {
  id?: string;
  name: string;
  category: string;
  materialType?: string;
  templateText: string;
}) {
  const user = await requireAuth();
  if (!can(user.role, "edit", "prompt_template")) throw new Error("无权限");

  const ts = now();
  if (data.id) {
    await db
      .update(promptTemplates)
      .set({ ...data, updatedAt: ts })
      .where(eq(promptTemplates.id, data.id));
  } else {
    await db.insert(promptTemplates).values({
      id: uuidv4(),
      ...data,
      createdById: user.id,
      createdAt: ts,
      updatedAt: ts,
    });
  }
  revalidatePath("/prompt-templates");
}

export async function deletePromptTemplate(id: string) {
  const user = await requireAuth();
  if (!can(user.role, "delete", "prompt_template")) throw new Error("无权限");
  await db.delete(promptTemplates).where(eq(promptTemplates.id, id));
  revalidatePath("/prompt-templates");
}

// ─── Personas ───

export async function getPersonas(userId?: string) {
  const user = await requireAuth();
  const uid = userId || user.id;
  return db.query.personas.findMany({
    where: eq(personas.userId, uid),
    orderBy: [desc(personas.createdAt)],
  });
}

export async function getActivePersona(userId: string) {
  return db.query.personas.findFirst({
    where: and(eq(personas.userId, userId), eq(personas.isActive, true)),
  });
}

export async function savePersona(data: {
  id?: string;
  name: string;
  accountType: string;
  background: Record<string, string>;
}) {
  const user = await requireAuth();
  if (!can(user.role, "edit", "persona")) throw new Error("无权限");

  const ts = now();
  if (data.id) {
    await db
      .update(personas)
      .set({
        name: data.name,
        accountType: data.accountType,
        backgroundJson: JSON.stringify(data.background),
      })
      .where(eq(personas.id, data.id));
  } else {
    const count = await db.query.personas.findMany({
      where: eq(personas.userId, user.id),
    });
    await db.insert(personas).values({
      id: uuidv4(),
      userId: user.id,
      name: data.name,
      accountType: data.accountType,
      backgroundJson: JSON.stringify(data.background),
      isActive: count.length === 0,
      createdAt: ts,
    });
  }
  revalidatePath("/personas");
}

export async function switchPersona(personaId: string) {
  const user = await requireAuth();
  await db
    .update(personas)
    .set({ isActive: false })
    .where(eq(personas.userId, user.id));
  await db
    .update(personas)
    .set({ isActive: true })
    .where(eq(personas.id, personaId));
  revalidatePath("/");
}

export async function deletePersona(id: string) {
  const user = await requireAuth();
  await db.delete(personas).where(eq(personas.id, id));
  revalidatePath("/personas");
}

export async function uploadSupplementFile(termId: string, formData: FormData) {
  const user = await requireAuth();
  const { ctx } = await getTermContext(termId, user.id, user.role);
  if (!can(user.role, "edit", "course_material", ctx)) throw new Error("无权限");

  const file = formData.get("file") as File;
  const filePath = await saveUpload(file, `supplements/${termId}`);
  await db
    .update(courseMaterials)
    .set({ supplementFilePath: filePath, updatedAt: now() })
    .where(eq(courseMaterials.courseTermId, termId));
  revalidatePath(`/courses/${termId}/materials`);
  return filePath;
}

export async function createUser(data: {
  email: string;
  name: string;
  password: string;
  role: UserRole;
}) {
  const user = await requireAuth();
  if (user.role !== "admin") throw new Error("无权限");

  const existing = await db.query.users.findFirst({
    where: eq(users.email, data.email),
  });
  if (existing) throw new Error("邮箱已存在");

  const passwordHash = await bcrypt.hash(data.password, 10);
  await db.insert(users).values({
    id: uuidv4(),
    email: data.email,
    name: data.name,
    passwordHash,
    role: data.role,
    createdAt: now(),
  });

  revalidatePath("/admin/users");
}

export async function updateUserRole(userId: string, role: UserRole) {
  const user = await requireAuth();
  if (user.role !== "admin") throw new Error("无权限");

  await db.update(users).set({ role }).where(eq(users.id, userId));
  revalidatePath("/admin/users");
}
