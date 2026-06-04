import type { PermissionResource } from "./matrix";
import { can, canAny } from "./matrix";
import type { UserRole } from "@/lib/constants";

export const TERM_NAV_ITEMS: Array<{
  suffix: string;
  label: string;
  resource: PermissionResource;
}> = [
  { suffix: "", label: "概览", resource: "course_term" },
  { suffix: "/materials", label: "基础素材", resource: "course_material" },
  { suffix: "/calendar", label: "营销日历", resource: "calendar_gantt" },
  { suffix: "/items", label: "物料生成", resource: "material_plan" },
  { suffix: "/private-copy", label: "私域话术", resource: "private_copy" },
  { suffix: "/risk", label: "公域风控", resource: "risk_check" },
  { suffix: "/in-course", label: "课中素材", resource: "in_course_asset" },
  { suffix: "/publish", label: "发布记录", resource: "publish_record" },
  { suffix: "/review", label: "复盘结项", resource: "effect_rating" },
];

export function canAccessTermNavItem(
  role: UserRole,
  resource: PermissionResource,
): boolean {
  if (resource === "course_term") {
    return (
      can(role, "view", "course_term") ||
      can(role, "view", "private_copy") ||
      can(role, "view", "material_plan") ||
      role === "pm" ||
      role === "admin" ||
      role === "sales"
    );
  }
  if (resource === "calendar_gantt") {
    return (
      canAny(role, "calendar_gantt") || canAny(role, "calendar_day")
    );
  }
  if (resource === "effect_rating") {
    return (
      canAny(role, "effect_rating") || canAny(role, "closure_report")
    );
  }
  return canAny(role, resource);
}
