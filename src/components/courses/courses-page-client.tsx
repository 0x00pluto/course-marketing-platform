"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { MasterDetailLayout } from "@/components/layout/master-detail-layout";
import { CreateCourseForm } from "@/components/courses/create-course-form";
import {
  COURSE_CATEGORY_LABELS,
  COURSE_TERM_STATUS_LABELS,
  COURSE_CATEGORIES,
  COURSE_TERM_STATUSES,
  type CourseCategory,
  type CourseTermStatus,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

interface Term {
  id: string;
  termLabel: string;
  category: string;
  status: string;
  startDate: string;
  currentPhaseLabel?: string | null;
}

interface User {
  id: string;
  name: string;
  role: string;
}

export function CoursesPageClient({
  terms,
  users,
  selectedId,
  canCreate,
}: {
  terms: Term[];
  users: User[];
  selectedId?: string;
  canCreate: boolean;
}) {
  const searchParams = useSearchParams();
  const categoryFilter = searchParams.get("category") || "";
  const statusFilter = searchParams.get("status") || "";

  function buildHref(next: { category?: string; status?: string }) {
    const params = new URLSearchParams();
    const category = next.category ?? categoryFilter;
    const status = next.status ?? statusFilter;
    if (category) params.set("category", category);
    if (status) params.set("status", status);
    const q = params.toString();
    return q ? `/courses?${q}` : "/courses";
  }

  const filtered = terms.filter((t) => {
    if (categoryFilter && t.category !== categoryFilter) return false;
    if (statusFilter && t.status !== statusFilter) return false;
    return true;
  });

  const activeId = selectedId || filtered[0]?.id;

  return (
    <MasterDetailLayout
      list={
        <div className="flex h-full flex-col">
          <div className="border-b p-4">
            <h2 className="font-semibold">课程列表</h2>
            <div className="mt-2 flex flex-wrap gap-1">
              <Link
                href={buildHref({ category: "" })}
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs",
                  !categoryFilter ? "bg-primary text-primary-foreground" : "bg-muted",
                )}
              >
                全部
              </Link>
              {COURSE_CATEGORIES.map((c) => (
                <Link
                  key={c}
                  href={buildHref({ category: c })}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs",
                    categoryFilter === c
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted",
                  )}
                >
                  {COURSE_CATEGORY_LABELS[c]}
                </Link>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              <Link
                href={buildHref({ status: "" })}
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs",
                  !statusFilter ? "bg-primary text-primary-foreground" : "bg-muted",
                )}
              >
                全部状态
              </Link>
              {COURSE_TERM_STATUSES.map((s) => (
                <Link
                  key={s}
                  href={buildHref({ status: s })}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs",
                    statusFilter === s
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted",
                  )}
                >
                  {COURSE_TERM_STATUS_LABELS[s]}
                </Link>
              ))}
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {filtered.map((term) => (
              <Link
                key={term.id}
                href={`/courses?selected=${term.id}`}
                className={cn(
                  "mb-1 block rounded-lg p-3 transition-colors hover:bg-muted",
                  activeId === term.id && "bg-primary/10 ring-1 ring-primary/20",
                )}
              >
                <p className="text-sm font-medium leading-snug">{term.termLabel}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  <Badge variant="outline" className="text-[10px]">
                    {COURSE_CATEGORY_LABELS[term.category as CourseCategory]}
                  </Badge>
                  {term.currentPhaseLabel && (
                    <Badge variant="secondary" className="text-[10px]">
                      {term.currentPhaseLabel}
                    </Badge>
                  )}
                  <Badge variant="secondary" className="text-[10px]">
                    {COURSE_TERM_STATUS_LABELS[term.status as CourseTermStatus]}
                  </Badge>
                </div>
              </Link>
            ))}
            {filtered.length === 0 && (
              <p className="p-4 text-center text-sm text-muted-foreground">
                暂无课程
              </p>
            )}
          </div>
        </div>
      }
      detail={
        canCreate ? (
          <div>
            <h2 className="mb-4 text-lg font-semibold">创建课程期数</h2>
            <CreateCourseForm users={users} />
          </div>
        ) : activeId ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">请从左侧选择课程查看详情</p>
            <Link
              href={`/courses/${activeId}`}
              className="mt-4 inline-block text-primary underline"
            >
              进入课程详情 →
            </Link>
          </div>
        ) : (
          <p className="py-12 text-center text-muted-foreground">暂无课程数据</p>
        )
      }
    />
  );
}
