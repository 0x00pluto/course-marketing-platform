import type { UserRole } from "@/lib/constants";
import { can, canAny } from "./matrix";

/** 角色可进入的课程列表页：全局列表或「我的课程」；无权限则 null */
export function getCourseListNav(role: UserRole): {
  href: string;
  label: string;
} | null {
  if (can(role, "view", "course_term")) {
    return { href: "/courses", label: "课程管理" };
  }
  if (
    canAny(role, "material_plan") ||
    role === "sales" ||
    role === "course_owner"
  ) {
    return { href: "/my-courses", label: "我的课程" };
  }
  return null;
}
