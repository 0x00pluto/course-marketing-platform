import { notFound } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { courseTerms, courseTermAssignments } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import type { UserRole } from "@/lib/constants";
import {
  can,
  canAny,
  type PermissionContext,
  type PermissionResource,
} from "./matrix";

export async function getTermPermissionContext(
  termId: string,
  userId: string,
): Promise<PermissionContext & { termExists: boolean }> {
  const term = await db.query.courseTerms.findFirst({
    where: eq(courseTerms.id, termId),
  });
  if (!term) return { termExists: false };

  const assignment = await db.query.courseTermAssignments.findFirst({
    where: and(
      eq(courseTermAssignments.courseTermId, termId),
      eq(courseTermAssignments.userId, userId),
    ),
  });

  return {
    termExists: true,
    isOwner: term.ownerId === userId,
    isAssignedMarketer: term.marketerId === userId,
    isAssignedSales: !!assignment,
  };
}

export function canViewTermOverview(
  role: UserRole,
  ctx: PermissionContext,
): boolean {
  if (can(role, "view", "course_term", ctx)) return true;
  if (ctx.isOwner || ctx.isAssignedMarketer || ctx.isAssignedSales) return true;
  if (role === "pm" || role === "admin") return true;
  return false;
}

export async function requireTermPageAccess(
  termId: string,
  resource: PermissionResource,
) {
  const user = await requireAuth();
  const ctx = await getTermPermissionContext(termId, user.id);
  if (!ctx.termExists) notFound();

  let allowed = false;
  if (resource === "course_term") {
    allowed = canViewTermOverview(user.role, ctx);
  } else if (resource === "calendar_gantt") {
    allowed =
      canAny(user.role, "calendar_gantt", ctx) ||
      canAny(user.role, "calendar_day", ctx);
  } else if (resource === "effect_rating") {
    allowed =
      canAny(user.role, "effect_rating", ctx) ||
      canAny(user.role, "closure_report", ctx);
  } else {
    allowed = canAny(user.role, resource, ctx);
  }

  if (!allowed) notFound();

  return { user, ctx };
}
