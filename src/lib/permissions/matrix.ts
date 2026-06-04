import type { UserRole } from "@/lib/constants";

export type PermissionAction = "view" | "edit" | "create" | "delete";
export type PermissionResource =
  | "course_term"
  | "course_material"
  | "selling_points"
  | "calendar_gantt"
  | "calendar_day"
  | "material_plan"
  | "private_copy"
  | "persona"
  | "risk_check"
  | "in_course_asset"
  | "publish_record"
  | "effect_rating"
  | "closure_report"
  | "knowledge"
  | "prompt_template";

type MatrixEntry = Record<
  PermissionResource,
  PermissionAction[] | "none" | "partial"
>;

const FULL: PermissionAction[] = ["view", "edit", "create", "delete"];
const VIEW: PermissionAction[] = ["view"];
const NONE = "none" as const;
const PARTIAL = "partial" as const;

export const PERMISSION_MATRIX: Record<UserRole, MatrixEntry> = {
  course_owner: {
    course_term: FULL,
    course_material: FULL,
    selling_points: FULL,
    calendar_gantt: FULL,
    calendar_day: VIEW,
    material_plan: VIEW,
    private_copy: PARTIAL,
    persona: NONE,
    risk_check: VIEW,
    in_course_asset: FULL,
    publish_record: VIEW,
    effect_rating: VIEW,
    closure_report: FULL,
    knowledge: NONE,
    prompt_template: NONE,
  },
  marketer: {
    course_term: NONE,
    course_material: VIEW,
    selling_points: VIEW,
    calendar_gantt: VIEW,
    calendar_day: FULL,
    material_plan: FULL,
    private_copy: FULL,
    persona: FULL,
    risk_check: FULL,
    in_course_asset: FULL,
    publish_record: FULL,
    effect_rating: FULL,
    closure_report: VIEW,
    knowledge: NONE,
    prompt_template: NONE,
  },
  sales: {
    course_term: NONE,
    course_material: VIEW,
    selling_points: VIEW,
    calendar_gantt: NONE,
    calendar_day: PARTIAL,
    material_plan: PARTIAL,
    private_copy: FULL,
    persona: FULL,
    risk_check: NONE,
    in_course_asset: NONE,
    publish_record: PARTIAL,
    effect_rating: NONE,
    closure_report: NONE,
    knowledge: NONE,
    prompt_template: NONE,
  },
  pm: {
    course_term: VIEW,
    course_material: VIEW,
    selling_points: VIEW,
    calendar_gantt: VIEW,
    calendar_day: NONE,
    material_plan: NONE,
    private_copy: NONE,
    persona: NONE,
    risk_check: NONE,
    in_course_asset: VIEW,
    publish_record: NONE,
    effect_rating: VIEW,
    closure_report: FULL,
    knowledge: NONE,
    prompt_template: NONE,
  },
  ops: {
    course_term: NONE,
    course_material: NONE,
    selling_points: NONE,
    calendar_gantt: NONE,
    calendar_day: NONE,
    material_plan: NONE,
    private_copy: NONE,
    persona: NONE,
    risk_check: NONE,
    in_course_asset: NONE,
    publish_record: NONE,
    effect_rating: VIEW,
    closure_report: VIEW,
    knowledge: FULL,
    prompt_template: FULL,
  },
  admin: {
    course_term: VIEW,
    course_material: VIEW,
    selling_points: VIEW,
    calendar_gantt: VIEW,
    calendar_day: NONE,
    material_plan: NONE,
    private_copy: NONE,
    persona: NONE,
    risk_check: NONE,
    in_course_asset: VIEW,
    publish_record: VIEW,
    effect_rating: VIEW,
    closure_report: FULL,
    knowledge: VIEW,
    prompt_template: VIEW,
  },
};

export interface PermissionContext {
  isAssignedMarketer?: boolean;
  isAssignedSales?: boolean;
  isOwner?: boolean;
}

export function can(
  role: UserRole,
  action: PermissionAction,
  resource: PermissionResource,
  ctx?: PermissionContext,
): boolean {
  const entry = PERMISSION_MATRIX[role][resource];
  if (entry === NONE) return false;
  if (entry === PARTIAL) {
    if (!ctx) {
      if (
        resource === "private_copy" ||
        resource === "publish_record" ||
        resource === "material_plan" ||
        resource === "calendar_day"
      ) {
        return true;
      }
      return false;
    }
    if (resource === "private_copy" || resource === "publish_record") return true;
    if (resource === "material_plan" || resource === "calendar_day") {
      return ctx?.isAssignedSales === true || ctx?.isAssignedMarketer === true;
    }
    if (resource === "course_term" && action === "view") return ctx?.isOwner === true;
    return false;
  }
  return entry.includes(action);
}

export function canAny(
  role: UserRole,
  resource: PermissionResource,
  ctx?: PermissionContext,
): boolean {
  return (
    can(role, "view", resource, ctx) ||
    can(role, "edit", resource, ctx) ||
    can(role, "create", resource, ctx)
  );
}
