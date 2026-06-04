"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home } from "lucide-react";
import { getCourseTerm } from "@/actions/course.actions";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const LABEL_MAP: Record<string, string> = {
  courses: "课程管理",
  "my-courses": "我的课程",
  knowledge: "知识库",
  "prompt-templates": "提示词模板",
  personas: "人设管理",
  materials: "基础素材",
  calendar: "营销日历",
  items: "物料生成",
  "private-copy": "私域话术",
  risk: "公域风控",
  "in-course": "课中素材",
  publish: "发布记录",
  review: "复盘结项",
};

import type { UserRole } from "@/lib/constants";
import { getCourseListNav } from "@/lib/permissions/course-list-nav";

interface AppBreadcrumbProps {
  role: UserRole;
}

export function AppBreadcrumb({ role }: AppBreadcrumbProps) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const [termLabel, setTermLabel] = useState<string>();

  useEffect(() => {
    if (segments[0] !== "courses" || !segments[1] || segments[1] === "new") {
      setTermLabel(undefined);
      return;
    }

    let cancelled = false;
    getCourseTerm(segments[1]).then((term) => {
      if (!cancelled && term) setTermLabel(term.termLabel);
    });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const crumbs: Array<{ label: string; href?: string }> = [
    { label: "首页", href: "/" },
  ];

  if (segments[0] === "courses") {
    const listNav = getCourseListNav(role);
    if (listNav) {
      crumbs.push({ label: listNav.label, href: listNav.href });
    }
    if (segments[1] && segments[1] !== "new") {
      crumbs.push({
        label: termLabel || "课程详情",
        href: `/courses/${segments[1]}`,
      });
      if (segments[2]) {
        crumbs.push({ label: LABEL_MAP[segments[2]] || segments[2] });
      }
    }
  } else if (segments[0]) {
    crumbs.push({
      label: LABEL_MAP[segments[0]] || segments[0],
      href: segments.length > 1 ? `/${segments[0]}` : undefined,
    });
  }

  return (
    <Breadcrumb className="w-full">
      <BreadcrumbList>
        {crumbs.map((crumb, i) => (
          <span key={i} className="contents">
            {i > 0 && (
              <BreadcrumbSeparator>
                <ChevronRight className="size-3.5" />
              </BreadcrumbSeparator>
            )}
            <BreadcrumbItem>
              {crumb.href && i < crumbs.length - 1 ? (
                <BreadcrumbLink asChild>
                  <Link href={crumb.href} className="flex items-center gap-1">
                    {i === 0 && <Home className="size-3.5" />}
                    {crumb.label}
                  </Link>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </span>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
