"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { updateTaskStatus } from "@/actions/course.actions";
import { toast } from "sonner";

interface TodayTask {
  id: string;
  title: string;
  status: string;
  courseTermId: string;
  term?: { termLabel: string };
}

export function TodayTasksCard({ tasks }: { tasks: TodayTask[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [localTasks, setLocalTasks] = useState(tasks);

  function handleDone(taskId: string) {
    startTransition(async () => {
      try {
        await updateTaskStatus(taskId, "done");
        setLocalTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, status: "done" } : t)),
        );
        toast.success("任务已标记完成");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "操作失败");
      }
    });
  }

  if (localTasks.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">今日任务</CardTitle>
        <CardDescription>跨课程聚合的日视图任务</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {localTasks.map((task) => (
          <div
            key={task.id}
            className="flex items-center justify-between gap-2 rounded-lg border p-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium">{task.title}</p>
              <p className="text-xs text-muted-foreground">
                {task.term?.termLabel}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Badge variant={task.status === "done" ? "default" : "secondary"}>
                {task.status === "done" ? "已完成" : "待完成"}
              </Badge>
              {task.status !== "done" && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => handleDone(task.id)}
                >
                  标记完成
                </Button>
              )}
              <Button size="sm" variant="ghost" asChild>
                <Link href={`/courses/${task.courseTermId}/calendar`}>日历</Link>
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
