"use client";

import { cn } from "@/lib/utils";

interface MasterDetailLayoutProps {
  list: React.ReactNode;
  detail: React.ReactNode;
  listClassName?: string;
  detailClassName?: string;
}

export function MasterDetailLayout({
  list,
  detail,
  listClassName,
  detailClassName,
}: MasterDetailLayoutProps) {
  return (
    <div className="flex h-[calc(100vh-8.5rem)] gap-0 overflow-hidden rounded-xl border bg-card">
      <div
        className={cn(
          "w-80 shrink-0 overflow-y-auto border-r bg-muted/30",
          listClassName,
        )}
      >
        {list}
      </div>
      <div className={cn("flex-1 overflow-y-auto p-6", detailClassName)}>
        {detail}
      </div>
    </div>
  );
}
