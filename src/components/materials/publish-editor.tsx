"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { PLATFORM_LABELS, PLATFORMS, type Platform } from "@/lib/constants";
import { createPublishRecord } from "@/actions/course.actions";
import { toast } from "sonner";

interface Record {
  id: string;
  channel: string;
  contentType: string;
  contentSummary: string | null;
  publishedAt: string;
}

export function PublishEditor({
  termId,
  records,
  canCreate,
}: {
  termId: string;
  records: Record[];
  canCreate: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [channel, setChannel] = useState("wechat");
  const [contentType, setContentType] = useState("moments");
  const [summary, setSummary] = useState("");
  const [notes, setNotes] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        await createPublishRecord({
          termId,
          channel,
          contentType,
          contentSummary: summary,
          notes,
        });
        toast.success("发布记录已登记");
        setSummary("");
        setNotes("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "登记失败");
      }
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {canCreate && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <h3 className="font-medium">自主发布登记</h3>
          <div className="space-y-1">
            <Label>渠道</Label>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger>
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
          <div className="space-y-1">
            <Label>内容类型</Label>
            <Input value={contentType} onChange={(e) => setContentType(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>内容摘要</Label>
            <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} />
          </div>
          <div className="space-y-1">
            <Label>备注</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <Button type="submit" disabled={pending}>登记发布</Button>
        </form>
      )}
      <div className="space-y-2">
        <h3 className="font-medium">发布历史</h3>
        {records.map((r) => (
          <Card key={r.id}>
            <CardHeader className="py-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                {PLATFORM_LABELS[r.channel as Platform] || r.channel}
                <Badge variant="outline">{r.contentType}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              {r.contentSummary || "无摘要"}
              <p className="mt-1 text-xs">{r.publishedAt}</p>
            </CardContent>
          </Card>
        ))}
        {records.length === 0 && (
          <p className="text-sm text-muted-foreground">暂无发布记录</p>
        )}
      </div>
    </div>
  );
}
