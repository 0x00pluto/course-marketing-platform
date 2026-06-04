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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  saveEffectRating,
  generateClosureReport,
} from "@/actions/course.actions";
import { toast } from "sonner";

interface PersonaOption {
  id: string;
  name: string;
}

interface MaterialOption {
  id: string;
  label: string;
}

interface Rating {
  id: string;
  rating: string;
  notes: string | null;
  personaName?: string;
  materialLabel?: string;
}

export function ReviewEditor({
  termId,
  ratings,
  report,
  personas,
  materials,
  canRate,
  canReport,
}: {
  termId: string;
  ratings: Rating[];
  report: Record<string, unknown> | null;
  personas: PersonaOption[];
  materials: MaterialOption[];
  canRate: boolean;
  canReport: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [rating, setRating] = useState("medium");
  const [notes, setNotes] = useState("");
  const [personaId, setPersonaId] = useState(personas[0]?.id || "");
  const [materialContentId, setMaterialContentId] = useState(
    materials[0]?.id || "",
  );
  const [localReport, setLocalReport] = useState(report);

  function handleRate(e: React.FormEvent) {
    e.preventDefault();
    if (!personaId || !materialContentId) {
      toast.error("请选择人设与物料组合");
      return;
    }
    startTransition(async () => {
      try {
        await saveEffectRating({
          termId,
          personaId,
          materialContentId,
          rating,
          notes,
        });
        toast.success("效果已回填");
        setNotes("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "回填失败");
      }
    });
  }

  function handleGenerateReport() {
    startTransition(async () => {
      try {
        const r = await generateClosureReport(termId);
        setLocalReport(r);
        toast.success("结项报告已生成");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "生成失败");
      }
    });
  }

  const summary = localReport?.summary as Record<string, unknown> | undefined;
  const insights = localReport?.insights as string[] | undefined;

  return (
    <div className="space-y-6">
      {canRate && (
        <form onSubmit={handleRate} className="space-y-4 rounded-lg border p-4">
          <h3 className="font-medium">效果回填（人设 × 课程 × 物料）</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>人设</Label>
              <Select value={personaId} onValueChange={setPersonaId}>
                <SelectTrigger>
                  <SelectValue placeholder="选择人设" />
                </SelectTrigger>
                <SelectContent>
                  {personas.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>物料</Label>
              <Select
                value={materialContentId}
                onValueChange={setMaterialContentId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择物料" />
                </SelectTrigger>
                <SelectContent>
                  {materials.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label>效果判定</Label>
            <Select value={rating} onValueChange={setRating}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high">高</SelectItem>
                <SelectItem value="medium">中</SelectItem>
                <SelectItem value="low">低</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>备注</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>
          <Button type="submit" disabled={pending || !personas.length || !materials.length}>
            提交回填
          </Button>
          {(!personas.length || !materials.length) && (
            <p className="text-xs text-muted-foreground">
              需先配置人设并生成至少一条物料内容
            </p>
          )}
        </form>
      )}

      {ratings.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-medium">已回填记录</h3>
          {ratings.map((r) => (
            <div key={r.id} className="rounded border p-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={r.rating === "high" ? "default" : "secondary"}>
                  {r.rating === "high" ? "高" : r.rating === "medium" ? "中" : "低"}
                </Badge>
                {r.personaName && (
                  <span className="text-muted-foreground">人设：{r.personaName}</span>
                )}
                {r.materialLabel && (
                  <span className="text-muted-foreground">物料：{r.materialLabel}</span>
                )}
              </div>
              {r.notes && <p className="mt-1">{r.notes}</p>}
            </div>
          ))}
        </div>
      )}

      {canReport && (
        <div className="space-y-4">
          <Button onClick={handleGenerateReport} disabled={pending}>
            生成结项报告
          </Button>
          {localReport && (
            <Card>
              <CardHeader>
                <CardTitle>{String(localReport.title)}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {summary && (
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <p>发布次数：{String(summary.totalPublishes)}</p>
                    <p>回填数：{String(summary.totalRatings)}</p>
                    <p>高效果数：{String(summary.highEffectCount)}</p>
                    <p>高效果率：{String(summary.highEffectRate)}</p>
                  </div>
                )}
                {insights && (
                  <ul className="list-disc space-y-1 pl-5 text-sm">
                    {insights.map((ins, i) => (
                      <li key={i}>{ins}</li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
