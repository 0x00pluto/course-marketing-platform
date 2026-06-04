"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  COURSE_CATEGORIES,
  COURSE_CATEGORY_LABELS,
  TARGET_AUDIENCES,
  TARGET_AUDIENCE_LABELS,
} from "@/lib/constants";
import { createCourseTerm } from "@/actions/course.actions";
import { toast } from "sonner";

interface User {
  id: string;
  name: string;
  role: string;
}

export function CreateCourseForm({ users }: { users: User[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [category, setCategory] = useState("bootcamp");
  const [audiences, setAudiences] = useState<string[]>([]);
  const [selectedSales, setSelectedSales] = useState<string[]>([]);
  const [marketerId, setMarketerId] = useState("");
  const [workAccountId, setWorkAccountId] = useState("");

  const marketers = users.filter((u) => u.role === "marketer");
  const salesUsers = users.filter((u) => u.role === "sales");

  function toggleAudience(a: string) {
    setAudiences((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a],
    );
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        const id = await createCourseTerm({
          category,
          termLabel: fd.get("termLabel") as string,
          startDate: fd.get("startDate") as string,
          enrollmentDeadline: fd.get("enrollmentDeadline") as string,
          marketerId: marketerId || undefined,
          workAccountUserId: workAccountId || undefined,
          targetAudiences: audiences,
          salesUserIds: selectedSales,
        });
        toast.success("课程期数创建成功");
        router.push(`/courses/${id}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "创建失败");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>课程分类</Label>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {COURSE_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {COURSE_CATEGORY_LABELS[c]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="termLabel">期数标识</Label>
        <Input
          id="termLabel"
          name="termLabel"
          placeholder="如：AI应用开发实训营 第4期"
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="startDate">开课时间</Label>
          <Input id="startDate" name="startDate" type="date" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="enrollmentDeadline">报名截止时间</Label>
          <Input
            id="enrollmentDeadline"
            name="enrollmentDeadline"
            type="date"
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>目标用户类型</Label>
        <div className="grid grid-cols-2 gap-2">
          {TARGET_AUDIENCES.map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={audiences.includes(a)}
                onCheckedChange={() => toggleAudience(a)}
              />
              {TARGET_AUDIENCE_LABELS[a]}
            </label>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="marketerId">营销人员</Label>
        <Select value={marketerId} onValueChange={setMarketerId}>
          <SelectTrigger>
            <SelectValue placeholder="选择营销人员" />
          </SelectTrigger>
          <SelectContent>
            {marketers.map((u) => (
              <SelectItem key={u.id} value={u.id}>
                {u.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="workAccountUserId">官方工作账号</Label>
        <Select value={workAccountId} onValueChange={setWorkAccountId}>
          <SelectTrigger>
            <SelectValue placeholder="选择官方发布账号" />
          </SelectTrigger>
          <SelectContent>
            {marketers.map((u) => (
              <SelectItem key={u.id} value={u.id}>
                {u.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {salesUsers.length > 0 && (
        <div className="space-y-2">
          <Label>授权销售人员</Label>
          {salesUsers.map((u) => (
            <label key={u.id} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={selectedSales.includes(u.id)}
                onCheckedChange={() =>
                  setSelectedSales((prev) =>
                    prev.includes(u.id)
                      ? prev.filter((x) => x !== u.id)
                      : [...prev, u.id],
                  )
                }
              />
              {u.name}
            </label>
          ))}
        </div>
      )}
      <Button type="submit" disabled={pending} className="w-full">
        <Plus className="mr-1 size-4" />
        {pending ? "创建中..." : "创建课程期数"}
      </Button>
    </form>
  );
}
