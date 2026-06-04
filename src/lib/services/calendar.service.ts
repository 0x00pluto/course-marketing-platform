import { addDays, differenceInDays, parseISO, format } from "date-fns";
import type { PhaseType } from "@/lib/constants";

export interface PhaseSuggestion {
  phaseType: PhaseType;
  startDate: string;
  endDate: string;
}

export function suggestPhases(
  enrollmentDeadline: string,
  startDate: string,
): PhaseSuggestion[] {
  const deadline = parseISO(enrollmentDeadline);
  const start = parseISO(startDate);
  const totalDays = Math.max(differenceInDays(deadline, addDays(start, -30)), 7);

  const preheatDays = Math.round(totalDays * 0.2);
  const intensiveDays = Math.round(totalDays * 0.6);
  const countdownDays = Math.max(totalDays - preheatDays - intensiveDays, 1);

  const phaseStart = addDays(deadline, -totalDays);

  const preheatEnd = addDays(phaseStart, preheatDays - 1);
  const intensiveStart = addDays(preheatEnd, 1);
  const intensiveEnd = addDays(intensiveStart, intensiveDays - 1);
  const countdownStart = addDays(intensiveEnd, 1);
  const countdownEnd = addDays(deadline, -1);

  const afterEnd = addDays(start, 7);

  return [
    {
      phaseType: "preheat",
      startDate: format(phaseStart, "yyyy-MM-dd"),
      endDate: format(preheatEnd, "yyyy-MM-dd"),
    },
    {
      phaseType: "intensive",
      startDate: format(intensiveStart, "yyyy-MM-dd"),
      endDate: format(intensiveEnd, "yyyy-MM-dd"),
    },
    {
      phaseType: "countdown",
      startDate: format(countdownStart, "yyyy-MM-dd"),
      endDate: format(countdownEnd, "yyyy-MM-dd"),
    },
    {
      phaseType: "in_course",
      startDate: format(start, "yyyy-MM-dd"),
      endDate: format(start, "yyyy-MM-dd"),
    },
    {
      phaseType: "after",
      startDate: format(addDays(start, 1), "yyyy-MM-dd"),
      endDate: format(afterEnd, "yyyy-MM-dd"),
    },
  ];
}

export function generateDailyTasks(
  phases: Array<{ phaseType: string; startDate: string; endDate: string }>,
  termLabel: string,
): Array<{ taskDate: string; taskType: string; title: string; description?: string }> {
  const tasks: Array<{
    taskDate: string;
    taskType: string;
    title: string;
    description?: string;
  }> = [];

  for (const phase of phases) {
    const start = parseISO(phase.startDate);
    const end = parseISO(phase.endDate);
    let current = start;

    while (current <= end) {
      const dateStr = format(current, "yyyy-MM-dd");
      if (phase.phaseType === "preheat") {
        tasks.push({
          taskDate: dateStr,
          taskType: "official_moments",
          title: `[预热] ${termLabel} 官方朋友圈发布`,
          description: "发布课程预告或师资介绍内容",
        });
      } else if (phase.phaseType === "intensive") {
        tasks.push({
          taskDate: dateStr,
          taskType: "official_moments",
          title: `[密集宣传] ${termLabel} 官方朋友圈发布`,
          description: "发布卖点海报或学员案例",
        });
        if (current.getDay() === 3) {
          tasks.push({
            taskDate: dateStr,
            taskType: "video",
            title: `[密集宣传] ${termLabel} 短视频发布`,
            description: "抖音/视频号发布短视频",
          });
        }
      } else if (phase.phaseType === "countdown") {
        tasks.push({
          taskDate: dateStr,
          taskType: "official_moments",
          title: `[倒计时] ${termLabel} 报名截止提醒`,
          description: "强调名额有限，引导咨询",
        });
      } else if (phase.phaseType === "in_course") {
        tasks.push({
          taskDate: dateStr,
          taskType: "in_course_collect",
          title: `[课中] 采集现场照片/学员故事`,
          description: "上传课中素材并发布即时动态",
        });
        tasks.push({
          taskDate: dateStr,
          taskType: "in_course_publish",
          title: `[课中] 发布课中动态朋友圈`,
          description: "基于采集素材发布即时内容",
        });
      } else if (phase.phaseType === "after") {
        tasks.push({
          taskDate: dateStr,
          taskType: "after_course",
          title: `[课后] ${termLabel} 口碑/案例宣传`,
          description: "发布学员反馈、成果展示",
        });
      }
      current = addDays(current, 1);
    }
  }

  return tasks;
}
