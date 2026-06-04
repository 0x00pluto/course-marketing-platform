"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PLATFORM_LABELS, PLATFORMS, type Platform } from "@/lib/constants";
import {
  runRiskCheck,
  updateGeneratedContent,
  markRiskCheckCorrected,
} from "@/actions/course.actions";
import { toast } from "sonner";

interface ContentItem {
  id: string;
  step: string;
  contentJson: string;
  materialType: string;
}

interface RiskCheck {
  id: string;
  platform: string;
  violationsJson: string;
  status: string;
}

export function RiskEditor({
  contents,
  existingChecks,
}: {
  contents: ContentItem[];
  existingChecks: RiskCheck[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selectedId, setSelectedId] = useState(contents[0]?.id || "");
  const [platform, setPlatform] = useState("douyin");
  const [editedText, setEditedText] = useState("");
  const [violations, setViolations] = useState<
    Array<{ description: string; severity: string; matchedText: string }>
  >([]);
  const [lastCheckId, setLastCheckId] = useState<string | null>(null);

  const selected = contents.find((c) => c.id === selectedId);
  const contentText = selected
    ? Object.values(JSON.parse(selected.contentJson) as Record<string, string>).join("\n")
    : "";

  const displayText = editedText || contentText;

  function handleSelectContent(id: string) {
    setSelectedId(id);
    const item = contents.find((c) => c.id === id);
    if (item) {
      setEditedText(
        Object.values(JSON.parse(item.contentJson) as Record<string, string>).join("\n"),
      );
    }
    setViolations([]);
    setLastCheckId(null);
  }

  function handleCheck() {
    if (!selectedId) return;
    startTransition(async () => {
      try {
        const result = await runRiskCheck(selectedId, platform, displayText);
        setViolations(result.violations);
        setLastCheckId(result.checkId);
        if (result.violations.length === 0) {
          toast.success("风控筛查通过，未发现违规项");
        } else {
          toast.warning(`发现 ${result.violations.length} 个疑似违规项`);
        }
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "筛查失败");
      }
    });
  }

  function handleSaveEdit() {
    if (!selectedId || !selected) return;
    const keys = Object.keys(JSON.parse(selected.contentJson));
    const contentJson: Record<string, string> = {};
    if (keys.length === 1) {
      contentJson[keys[0]] = displayText;
    } else {
      contentJson.body = displayText;
    }
    startTransition(async () => {
      try {
        await updateGeneratedContent(selectedId, contentJson);
        toast.success("内容已保存，可重新提交筛查");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "保存失败");
      }
    });
  }

  function handleMarkCorrected(checkId: string) {
    startTransition(async () => {
      try {
        await markRiskCheckCorrected(checkId);
        toast.success("已标记为已修正");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "操作失败");
      }
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="space-y-1">
          <Label>选择待筛查内容</Label>
          <Select value={selectedId} onValueChange={handleSelectContent}>
            <SelectTrigger>
              <SelectValue placeholder="选择已生成内容" />
            </SelectTrigger>
            <SelectContent>
              {contents.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.materialType} · {c.step}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>目标平台</Label>
          <Select value={platform} onValueChange={setPlatform}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PLATFORMS.filter((p) => p !== "wechat").map((p) => (
                <SelectItem key={p} value={p}>
                  {PLATFORM_LABELS[p as Platform]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {selectedId && (
          <Card>
            <CardHeader className="py-3">
              <CardTitle className="text-sm">编辑待筛查内容</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Textarea
                value={displayText}
                onChange={(e) => setEditedText(e.target.value)}
                rows={8}
              />
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={handleSaveEdit} disabled={pending}>
                  保存修改
                </Button>
                <Button size="sm" onClick={handleCheck} disabled={pending}>
                  提交风控筛查
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="font-medium">筛查结果</h3>
        {violations.length === 0 ? (
          <Alert>
            <AlertTitle>暂无违规</AlertTitle>
            <AlertDescription>修改内容后重新提交筛查，结果将显示在此</AlertDescription>
          </Alert>
        ) : (
          violations.map((v, i) => (
            <Alert key={i} variant={v.severity === "error" ? "destructive" : "default"}>
              <AlertTitle className="flex items-center gap-2">
                {v.description}
                <Badge variant={v.severity === "error" ? "destructive" : "secondary"}>
                  {v.severity === "error" ? "严重" : "警告"}
                </Badge>
              </AlertTitle>
              <AlertDescription>
                匹配内容：「{v.matchedText}」
              </AlertDescription>
            </Alert>
          ))
        )}

        {lastCheckId && violations.length > 0 && (
          <Button
            variant="secondary"
            onClick={() => handleMarkCorrected(lastCheckId)}
            disabled={pending}
          >
            标记本次筛查已修正
          </Button>
        )}

        {existingChecks.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground">历史记录</h4>
            {existingChecks.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded border p-2 text-sm">
                <span>
                  {PLATFORM_LABELS[c.platform as Platform]} ·{" "}
                  <Badge
                    variant={
                      c.status === "passed" || c.status === "corrected"
                        ? "default"
                        : "destructive"
                    }
                  >
                    {c.status === "passed"
                      ? "通过"
                      : c.status === "corrected"
                        ? "已修正"
                        : "未通过"}
                  </Badge>
                </span>
                {c.status === "failed" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleMarkCorrected(c.id)}
                    disabled={pending}
                  >
                    标记已修正
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
