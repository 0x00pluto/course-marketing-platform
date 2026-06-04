"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Calendar,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Library,
  MessageSquare,
  Shield,
  Sparkles,
  Upload,
  UserCircle,
  Users,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import type { UserRole } from "@/lib/constants";
import { canAny } from "@/lib/permissions/matrix";
import { TERM_NAV_ITEMS, canAccessTermNavItem } from "@/lib/permissions/term-nav";

const NAV_ICONS: Record<string, typeof LayoutDashboard> = {
  "": LayoutDashboard,
  "/materials": FileText,
  "/calendar": Calendar,
  "/items": ClipboardList,
  "/private-copy": MessageSquare,
  "/risk": Shield,
  "/in-course": Upload,
  "/publish": Users,
  "/review": BookOpen,
};

const NAV_ITEMS = [
  { href: "/", label: "工作台", icon: LayoutDashboard, resource: null },
  { href: "/courses", label: "课程管理", icon: GraduationCap, resource: "course_term" as const },
  { href: "/my-courses", label: "我的课程", icon: BookOpen, resource: "material_plan" as const },
  { href: "/knowledge", label: "知识库", icon: Library, resource: "knowledge" as const },
  { href: "/prompt-templates", label: "提示词模板", icon: Sparkles, resource: "prompt_template" as const },
  { href: "/personas", label: "人设管理", icon: UserCircle, resource: "persona" as const },
  { href: "/admin/users", label: "用户管理", icon: Users, adminOnly: true as const },
];

interface ModuleSidebarProps {
  role: UserRole;
}

export function ModuleSidebar({ role }: ModuleSidebarProps) {
  const pathname = usePathname();
  const termIdFromPath = pathname.match(/^\/courses\/([^/]+)/)?.[1];
  const termId =
    termIdFromPath && termIdFromPath !== "new" ? termIdFromPath : undefined;

  const visibleNav = NAV_ITEMS.filter((item) => {
    if ("adminOnly" in item && item.adminOnly) return role === "admin";
    return !item.resource || canAny(role, item.resource);
  });

  const visibleTermNav = TERM_NAV_ITEMS.filter((item) =>
    canAccessTermNavItem(role, item.resource),
  );

  return (
    <Sidebar collapsible="icon" className="border-r">
      <SidebarHeader className="border-b px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-primary">
          <GraduationCap className="size-5" />
          <span className="group-data-[collapsible=icon]:hidden">课程营销平台</span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>导航</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleNav.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                  >
                    <Link href={item.href}>
                      <item.icon className="size-4" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {termId && visibleTermNav.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel>当前课程</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {visibleTermNav.map((item) => {
                  const href = `/courses/${termId}${item.suffix}`;
                  const Icon = NAV_ICONS[item.suffix] || LayoutDashboard;
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton asChild isActive={pathname === href}>
                        <Link href={href}>
                          <Icon className="size-4" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
