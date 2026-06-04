"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MasterDetailLayout } from "@/components/layout/master-detail-layout";
import { CopyButton } from "@/components/ai/copy-button";
import {
  MATERIAL_TYPE_LABELS,
  MATERIAL_TYPES,
  PLATFORM_LABELS,
  PLATFORMS,
  TARGET_AUDIENCE_LABELS,
  type MaterialType,
  type Platform,
  type TargetAudience,
} from "@/lib/constants";
import {
  createMaterialPlan,
  confirmMaterialPlan,
  addMaterialPlanItem,
  removeMaterialPlanItem,
  generateMaterialContent,
} from "@/actions/course.actions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface PlanItem {
  id: string;
  materialType: string;
  status: string;
}

interface SellingPoint {
  id: string;
  content: string;
  confirmed: boolean;
}

export function ItemsEditor({
  termId,
  plan,
  items,
  sellingPoints,
  targetAudiences,
  canEdit,
}: {
  termId: string;
  plan: { id: string; confirmedAt: string | null } | null;
  items: PlanItem[];
  sellingPoints: SellingPoint[];
  targetAudiences: string[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selectedId, setSelectedId] = useState(items[0]?.id || "");
  const [step, setStep] = useState("scene_pain");
  const [channel, setChannel] = useState("wechat");
  const [audience, setAudience] = useState(
    targetAudiences[0] || "career_transition",
  );
  const [selectedPoints, setSelectedPoints] = useState<string[]>([]);
  const [userNote, setUserNote] = useState("");
  const [discussion, setDiscussion] = useState<string[]>([]);
  const [outputs, setOutputs] = useState<Record<string, unknown>>({});
  const [addType, setAddType] = useState<MaterialType>("poster");

  const selected = items.find((i) => i.id === selectedId);
  const planLocked = !!plan?.confirmedAt;

  function handleCreatePlan() {
    startTransition(async () => {
      await createMaterialPlan(termId);
      toast.success("物料清单已生成");
      router.refresh();
    });
  }

  function handleConfirmPlan() {
    startTransition(async () => {
      await confirmMaterialPlan(termId);
      toast.success("物料清单已确认");
      router.refresh();
    });
  }

  function handleAddItem() {
    startTransition(async () => {
      try {
        await addMaterialPlanItem(termId, addType);
        toast.success("已添加物料项");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "添加失败");
      }
    });
  }

  function handleRemoveItem(itemId: string) {
    startTransition(async () => {
      try {
        await removeMaterialPlanItem(itemId);
        toast.success("已移除物料项");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "移除失败");
      }
    });
  }

  function handleGenerate(regenerate = false) {
    if (!selectedId) return;
    const note = userNote.trim();
    const nextDiscussion = note ? [...discussion, note] : discussion;

    startTransition(async () => {
      try {
        const previousContent = regenerate
          ? Object.entries(outputs)
              .map(([k, v]) => `${k}: ${String(v)}`)
              .join("\n")
          : undefined;

        const result = await generateMaterialContent(selectedId, step, {
          channel,
          sellingPointIds: selectedPoints,
          userNote: note,
          audience,
          previousContent,
          discussionNotes: regenerate ? nextDiscussion : undefined,
        });
        setOutputs(result.contentJson);
        if (note) setDiscussion(nextDiscussion);
        setUserNote("");
        toast.success(regenerate ? "已基于讨论重新生成" : "内容生成完成");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "生成失败");
      }
    });
  }

  const steps =
    selected?.materialType === "poster"
      ? ["scene_pain", "poster_copy", "image_prompt"]
      : selected?.materialType === "video"
        ? ["scene_pain", "video_script"]
        : ["scene_pain", "moments_copy"];

  const stepLabels: Record<string, string> = {
    scene_pain: "场景痛点",
    poster_copy: "海报文案",
    image_prompt: "作图提示词",
    moments_copy: "朋友圈文案",
    video_script: "分镜脚本",
  };

  return (
    <MasterDetailLayout
      list={
        <div className="flex h-full flex-col">
          <div className="border-b p-4">
            <h3 className="font-medium">物料清单</h3>
            {canEdit && !plan && (
              <Button size="sm" className="mt-2 w-full" onClick={handleCreatePlan} disabled={pending}>
                生成推荐清单
              </Button>
            )}
            {canEdit && plan && !planLocked && (
              <>
                <div className="mt-2 flex gap-1">
                  <Select value={addType} onValueChange={(v) => setAddType(v as MaterialType)}>
                    <SelectTrigger className="h-8 flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MATERIAL_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {MATERIAL_TYPE_LABELS[t]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button size="sm" variant="outline" onClick={handleAddItem} disabled={pending}>
                    添加
                  </Button>
                </div>
                <Button size="sm" className="mt-2 w-full" onClick={handleConfirmPlan} disabled={pending}>
                  确认清单
                </Button>
              </>
            )}
            {planLocked && (
              <Badge variant="secondary" className="mt-2">
                清单已锁定
              </Badge>
            )}
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {items.map((item) => (
              <div
                key={item.id}
                className={cn(
                  "mb-1 flex items-center gap-1 rounded-lg p-1",
                  selectedId === item.id && "bg-primary/10 ring-1 ring-primary/20",
                )}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="min-w-0 flex-1 rounded-md p-2 text-left transition-colors hover:bg-muted"
                >
                  <p className="text-sm font-medium">
                    {MATERIAL_TYPE_LABELS[item.materialType as MaterialType]}
                  </p>
                  <Badge variant="outline" className="mt-1 text-[10px]">
                    {item.status}
                  </Badge>
                </button>
                {canEdit && !planLocked && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="shrink-0 text-destructive"
                    onClick={() => handleRemoveItem(item.id)}
                    disabled={pending}
                  >
                    删
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      }
      detail={
        selected ? (
          <div className="space-y-4">
            <h3 className="font-semibold">
              {MATERIAL_TYPE_LABELS[selected.materialType as MaterialType]} · 分步生成
            </h3>

            <div className="flex flex-wrap gap-2">
              {steps.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={step === s ? "default" : "outline"}
                  onClick={() => setStep(s)}
                >
                  {stepLabels[s]}
                </Button>
              ))}
            </div>

            <div className="space-y-1">
              <Label>目标用户类型</Label>
              <Select value={audience} onValueChange={setAudience}>
                <SelectTrigger className="w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(targetAudiences.length ? targetAudiences : ["career_transition"]).map(
                    (a) => (
                      <SelectItem key={a} value={a}>
                        {TARGET_AUDIENCE_LABELS[a as TargetAudience] || a}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>

            {selected.materialType !== "poster" && (
              <div className="space-y-1">
                <Label>发布渠道</Label>
                <Select value={channel} onValueChange={setChannel}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLATFORMS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {PLATFORM_LABELS[p as Platform]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {step !== "scene_pain" && sellingPoints.length > 0 && (
              <div className="space-y-2">
                <Label>选择卖点</Label>
                {sellingPoints.filter((p) => p.confirmed).map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={selectedPoints.includes(p.id)}
                      onCheckedChange={() =>
                        setSelectedPoints((prev) =>
                          prev.includes(p.id)
                            ? prev.filter((x) => x !== p.id)
                            : [...prev, p.id],
                        )
                      }
                    />
                    {p.content}
                  </label>
                ))}
              </div>
            )}

            <div className="space-y-1">
              <Label>补充经验 / 与 AI 讨论</Label>
              <Textarea
                value={userNote}
                onChange={(e) => setUserNote(e.target.value)}
                rows={2}
                placeholder="输入修改意见，可多次讨论迭代..."
              />
            </div>

            {discussion.length > 0 && (
              <Card>
                <CardHeader className="py-2">
                  <CardTitle className="text-xs text-muted-foreground">讨论记录</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-xs text-muted-foreground">
                  {discussion.map((line, i) => (
                    <p key={i}>· {line}</p>
                  ))}
                </CardContent>
              </Card>
            )}

            {canEdit && (
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => handleGenerate(false)} disabled={pending}>
                  生成{stepLabels[step]}
                </Button>
                {Object.keys(outputs).length > 0 && (
                  <Button
                    variant="secondary"
                    onClick={() => handleGenerate(true)}
                    disabled={pending || !userNote.trim()}
                  >
                    基于讨论再生成
                  </Button>
                )}
              </div>
            )}

            {Object.keys(outputs).length > 0 && (
              <Card>
                <CardHeader className="py-3">
                  <CardTitle className="text-sm">生成结果</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {Object.entries(outputs).map(([key, val]) => (
                    <div key={key}>
                      <p className="mb-1 text-xs font-medium text-muted-foreground">{key}</p>
                      <p className="whitespace-pre-wrap text-sm">{String(val)}</p>
                      <CopyButton text={String(val)} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <p className="py-12 text-center text-muted-foreground">
            {plan ? "请从左侧选择物料项" : "请先生成物料清单"}
          </p>
        )
      }
    />
  );
}
