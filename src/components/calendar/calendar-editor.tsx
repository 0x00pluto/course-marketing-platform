"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PHASE_TYPE_LABELS, type PhaseType } from "@/lib/constants";
import {
  suggestMarketingPhases,
  saveAndPublishCalendar,
  getDayViewTasks,
  updateTaskStatus,
} from "@/actions/course.actions";
import { toast } from "sonner";

interface Phase {
  phaseType: string;
  startDate: string;
  endDate: string;
}

interface Task {
  id: string;
  taskDate: string;
  taskType: string;
  title: string;
  status: string;
  term?: { termLabel: string };
}

const PHASE_COLORS: Record<string, string> = {
  preheat: "bg-blue-200",
  intensive: "bg-emerald-200",
  countdown: "bg-amber-200",
  in_course: "bg-purple-200",
  after: "bg-rose-200",
};

export function CalendarEditor({
  termId,
  phases: initialPhases,
  tasks: initialTasks,
  canEdit,
  startDate,
  deadline,
}: {
  termId: string;
  phases: Phase[];
  tasks: Task[];
  canEdit: boolean;
  startDate: string;
  deadline: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [phases, setPhases] = useState<Phase[]>(initialPhases);
  const [viewDate, setViewDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [dayScope, setDayScope] = useState<"term" | "all">("term");
  const [dayTasks, setDayTasks] = useState<Task[]>(
    initialTasks.filter((t) => t.taskDate === format(new Date(), "yyyy-MM-dd")),
  );

  function handleSuggest() {
    startTransition(async () => {
      const suggested = await suggestMarketingPhases(termId);
      setPhases(suggested);
      toast.success("已生成 20/60/20 参考方案");
    });
  }

  function handlePublish() {
    startTransition(async () => {
      try {
        await saveAndPublishCalendar(termId, phases);
        toast.success("营销日历已发布");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "发布失败");
      }
    });
  }

  function updatePhase(i: number, field: "startDate" | "endDate", value: string) {
    const next = [...phases];
    next[i] = { ...next[i], [field]: value };
    setPhases(next);
  }

  async function loadDayTasks(date: string, scope = dayScope) {
    setViewDate(date);
    const tasks = await getDayViewTasks(
      date,
      scope === "term" ? { termId } : undefined,
    );
    setDayTasks(tasks as Task[]);
  }

  function handleScopeChange(scope: "term" | "all") {
    setDayScope(scope);
    loadDayTasks(viewDate, scope);
  }

  function handleTaskDone(taskId: string) {
    startTransition(async () => {
      await updateTaskStatus(taskId, "done");
      toast.success("任务已标记完成");
      loadDayTasks(viewDate);
      router.refresh();
    });
  }

  const minDate = phases.length
    ? phases.reduce((min, p) => (p.startDate < min ? p.startDate : min), phases[0].startDate)
    : deadline;
  const maxDate = startDate;

  const visibleDayTasks =
    dayTasks.length > 0
      ? dayTasks
      : dayScope === "term"
        ? initialTasks.filter((t) => t.taskDate === viewDate)
        : [];

  return (
    <Tabs defaultValue="gantt">
      <TabsList>
        <TabsTrigger value="gantt">甘特视图</TabsTrigger>
        <TabsTrigger value="day">日视图</TabsTrigger>
      </TabsList>

      <TabsContent value="gantt" className="space-y-4">
        {canEdit && (
          <div className="flex gap-2">
            <Button onClick={handleSuggest} disabled={pending} variant="secondary">
              生成参考方案
            </Button>
            <Button onClick={handlePublish} disabled={pending || phases.length === 0}>
              确认并发布日历
            </Button>
          </div>
        )}

        {phases.map((phase, i) => (
          <Card key={phase.phaseType}>
            <CardHeader className="py-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <span className={`inline-block size-3 rounded ${PHASE_COLORS[phase.phaseType]}`} />
                {PHASE_TYPE_LABELS[phase.phaseType as PhaseType]}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div>
                <Label>开始</Label>
                <Input
                  type="date"
                  value={phase.startDate}
                  onChange={(e) => updatePhase(i, "startDate", e.target.value)}
                  readOnly={!canEdit}
                />
              </div>
              <div>
                <Label>结束</Label>
                <Input
                  type="date"
                  value={phase.endDate}
                  onChange={(e) => updatePhase(i, "endDate", e.target.value)}
                  readOnly={!canEdit}
                />
              </div>
            </CardContent>
          </Card>
        ))}

        {phases.length > 0 && (
          <div className="rounded-lg border p-4">
            <p className="mb-3 text-sm font-medium">阶段时间轴</p>
            <div className="relative h-8 overflow-hidden rounded-full bg-muted">
              {phases.map((phase) => {
                const total = new Date(maxDate).getTime() - new Date(minDate).getTime() || 1;
                const left = ((new Date(phase.startDate).getTime() - new Date(minDate).getTime()) / total) * 100;
                const width = ((new Date(phase.endDate).getTime() - new Date(phase.startDate).getTime()) / total) * 100 + 2;
                return (
                  <div
                    key={phase.phaseType}
                    className={`absolute top-0 h-full ${PHASE_COLORS[phase.phaseType]}`}
                    style={{ left: `${Math.max(0, left)}%`, width: `${Math.min(100, width)}%` }}
                    title={PHASE_TYPE_LABELS[phase.phaseType as PhaseType]}
                  />
                );
              })}
            </div>
          </div>
        )}
      </TabsContent>

      <TabsContent value="day" className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Label>选择日期</Label>
            <Input
              type="date"
              value={viewDate}
              onChange={(e) => loadDayTasks(e.target.value)}
              className="w-auto"
            />
          </div>
          <div className="flex gap-1">
            <Button
              size="sm"
              variant={dayScope === "term" ? "default" : "outline"}
              onClick={() => handleScopeChange("term")}
            >
              当前课程
            </Button>
            <Button
              size="sm"
              variant={dayScope === "all" ? "default" : "outline"}
              onClick={() => handleScopeChange("all")}
            >
              我的全部课程
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          {visibleDayTasks.map((task) => (
            <div key={task.id} className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">{task.title}</p>
                <p className="text-xs text-muted-foreground">
                  {dayScope === "all" && task.term?.termLabel
                    ? `${task.term.termLabel} · ${task.taskType}`
                    : task.taskType}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={task.status === "done" ? "default" : "secondary"}>
                  {task.status === "done" ? "已完成" : "待完成"}
                </Badge>
                {task.status !== "done" && (
                  <Button size="sm" variant="outline" onClick={() => handleTaskDone(task.id)}>
                    标记完成
                  </Button>
                )}
              </div>
            </div>
          ))}
          {visibleDayTasks.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {initialTasks.length === 0 && dayScope === "term"
                ? "请先发布营销日历以生成日级任务"
                : "该日期暂无任务"}
            </p>
          )}
        </div>
      </TabsContent>
    </Tabs>
  );
}
