"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfidenceBadge } from "@/components/ai/confidence-badge";
import {
  saveCourseMaterial,
  runAIExtraction,
  confirmCourseMaterial,
  runSellingPointExtraction,
  confirmSellingPoints,
  uploadSupplementFile,
} from "@/actions/course.actions";
import { toast } from "sonner";
import type { ConfidenceLevel } from "@/lib/constants";

interface MaterialData {
  material: {
    id: string;
    courseName: string | null;
    coursePrice: string | null;
    courseOutline: string | null;
    teacherIntro: string | null;
    courseHighlights: string | null;
    targetStudents: string | null;
    supplementText: string | null;
    confirmed: boolean;
  } | null;
  confidences: Array<{
    fieldName: string;
    extractedValue: string | null;
    confidence: string;
  }>;
  sellingPoints: Array<{
    id: string;
    content: string;
    confidence: string;
    confirmed: boolean;
  }>;
}

export function MaterialsEditor({
  termId,
  data,
  canEdit,
}: {
  termId: string;
  data: MaterialData;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [points, setPoints] = useState(data.sellingPoints);

  const m = data.material;
  const readOnly = !canEdit || m?.confirmed;

  function fieldValue(name: string, conf?: { extractedValue: string | null }) {
    if (!m) return conf?.extractedValue ?? "";
    const val = m[name as keyof typeof m];
    if (typeof val === "string") return val;
    return conf?.extractedValue ?? "";
  }

  function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      try {
        await saveCourseMaterial(termId, {
          courseName: fd.get("courseName") as string,
          coursePrice: fd.get("coursePrice") as string,
          courseOutline: fd.get("courseOutline") as string,
          teacherIntro: fd.get("teacherIntro") as string,
          courseHighlights: fd.get("courseHighlights") as string,
          targetStudents: fd.get("targetStudents") as string,
        }, fd.get("supplementText") as string);
        toast.success("素材已保存");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "保存失败");
      }
    });
  }

  function handleExtract() {
    startTransition(async () => {
      try {
        await runAIExtraction(termId);
        toast.success("AI 提取完成");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "提取失败");
      }
    });
  }

  function handleConfirm() {
    startTransition(async () => {
      try {
        await confirmCourseMaterial(termId);
        toast.success("基础素材已确认");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "确认失败");
      }
    });
  }

  function handleSellingExtract() {
    startTransition(async () => {
      try {
        await runSellingPointExtraction(termId);
        toast.success("卖点提炼完成");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "提炼失败");
      }
    });
  }

  function handleConfirmPoints() {
    startTransition(async () => {
      try {
        await confirmSellingPoints(termId, points.map((p) => ({ id: p.id, content: p.content })));
        toast.success("卖点已确认");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "确认失败");
      }
    });
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      await uploadSupplementFile(termId, fd);
      toast.success("补充文档已上传");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "上传失败");
    }
  }

  return (
    <Tabs defaultValue="form">
      <TabsList>
        <TabsTrigger value="form">结构化模板</TabsTrigger>
        <TabsTrigger value="selling">卖点提炼</TabsTrigger>
      </TabsList>

      <TabsContent value="form" className="space-y-4">
        {m?.confirmed && (
          <Badge className="mb-2">已确认 · 只读模式</Badge>
        )}
        <form onSubmit={handleSave} className="space-y-4">
          {[
            { name: "courseName", label: "课程名称", type: "input" },
            { name: "coursePrice", label: "课程价格", type: "input" },
            { name: "courseOutline", label: "课程大纲", type: "textarea" },
            { name: "teacherIntro", label: "师资介绍", type: "textarea" },
            { name: "courseHighlights", label: "课程亮点", type: "textarea" },
            { name: "targetStudents", label: "目标学员", type: "textarea" },
          ].map((field) => {
            const conf = data.confidences.find((c) => c.fieldName === field.name);
            return (
              <div key={field.name} className="space-y-1">
                <div className="flex items-center gap-2">
                  <Label htmlFor={field.name}>{field.label}</Label>
                  {conf && (
                    <ConfidenceBadge level={conf.confidence as ConfidenceLevel} />
                  )}
                </div>
                {field.type === "textarea" ? (
                  <Textarea
                    id={field.name}
                    name={field.name}
                    defaultValue={fieldValue(field.name, conf)}
                    readOnly={readOnly}
                    rows={3}
                  />
                ) : (
                  <Input
                    id={field.name}
                    name={field.name}
                    defaultValue={fieldValue(field.name, conf)}
                    readOnly={readOnly}
                  />
                )}
              </div>
            );
          })}
          <div className="space-y-1">
            <Label htmlFor="supplementText">补充说明</Label>
            <Textarea
              id="supplementText"
              name="supplementText"
              defaultValue={m?.supplementText ?? ""}
              readOnly={readOnly}
              rows={2}
            />
          </div>
          {!readOnly && (
            <>
              <div className="space-y-1">
                <Label>补充文档上传</Label>
                <Input type="file" onChange={handleFileUpload} accept=".pdf,.doc,.docx,.txt" />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={pending}>保存</Button>
                <Button type="button" variant="secondary" disabled={pending} onClick={handleExtract}>
                  AI 结构化提取
                </Button>
                <Button type="button" variant="default" disabled={pending} onClick={handleConfirm}>
                  确认定稿
                </Button>
              </div>
            </>
          )}
        </form>
      </TabsContent>

      <TabsContent value="selling" className="space-y-4">
        {!readOnly && (
          <Button onClick={handleSellingExtract} disabled={pending}>
            AI 卖点提炼
          </Button>
        )}
        <div className="space-y-2">
          {(points.length ? points : data.sellingPoints).map((p, i) => (
            <Card key={p.id}>
              <CardHeader className="py-3">
                <div className="flex items-center gap-2">
                  <ConfidenceBadge level={p.confidence as ConfidenceLevel} />
                  {p.confirmed && <Badge variant="outline">已确认</Badge>}
                </div>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={points[i]?.content ?? p.content}
                  onChange={(e) => {
                    const next = [...points];
                    next[i] = { ...p, content: e.target.value };
                    setPoints(next);
                  }}
                  readOnly={readOnly}
                  rows={2}
                />
              </CardContent>
            </Card>
          ))}
        </div>
        {!readOnly && points.length > 0 && (
          <Button onClick={handleConfirmPoints} disabled={pending}>
            确认卖点列表
          </Button>
        )}
      </TabsContent>
    </Tabs>
  );
}
