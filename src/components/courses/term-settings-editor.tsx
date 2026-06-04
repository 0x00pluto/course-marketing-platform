"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  TARGET_AUDIENCES,
  TARGET_AUDIENCE_LABELS,
  type TargetAudience,
} from "@/lib/constants";
import { updateCourseTerm } from "@/actions/course.actions";
import { toast } from "sonner";

export function TermSettingsEditor({
  termId,
  initialAudiences,
  canEdit,
}: {
  termId: string;
  initialAudiences: string[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<string[]>(initialAudiences);

  function toggleAudience(a: string) {
    setSelected((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a],
    );
  }

  function handleSave() {
    if (selected.length === 0) {
      toast.error("请至少选择一个目标用户类型");
      return;
    }
    startTransition(async () => {
      try {
        await updateCourseTerm(termId, { targetAudiences: selected });
        toast.success("目标用户已更新");
        setEditing(false);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "保存失败");
      }
    });
  }

  if (!canEdit) {
    return (
      <div className="flex flex-wrap gap-1">
        {initialAudiences.map((a) => (
          <Badge key={a} variant="secondary" className="text-xs">
            {TARGET_AUDIENCE_LABELS[a as TargetAudience] || a}
          </Badge>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {!editing ? (
        <>
          <div className="flex flex-wrap gap-1">
            {initialAudiences.map((a) => (
              <Badge key={a} variant="secondary" className="text-xs">
                {TARGET_AUDIENCE_LABELS[a as TargetAudience] || a}
              </Badge>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            编辑目标用户
          </Button>
        </>
      ) : (
        <div className="space-y-3 rounded-lg border p-3">
          {TARGET_AUDIENCES.map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={selected.includes(a)}
                onCheckedChange={() => toggleAudience(a)}
              />
              {TARGET_AUDIENCE_LABELS[a]}
            </label>
          ))}
          <div className="flex gap-2">
            <Button size="sm" onClick={handleSave} disabled={pending}>
              保存
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSelected(initialAudiences);
                setEditing(false);
              }}
            >
              取消
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
