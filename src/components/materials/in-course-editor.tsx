"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { CopyButton } from "@/components/ai/copy-button";
import {
  uploadInCourseAsset,
  generateInCourseCopy,
} from "@/actions/course.actions";
import { toast } from "sonner";

interface Asset {
  id: string;
  filePath: string;
  assetType: string;
  caption: string | null;
  createdAt: string;
}

export function InCourseEditor({
  termId,
  assets,
  canUpload,
}: {
  termId: string;
  assets: Asset[];
  canUpload: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [assetType, setAssetType] = useState("photo");
  const [caption, setCaption] = useState("");
  const [generated, setGenerated] = useState<Record<string, string> | null>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("assetType", assetType);
    fd.append("caption", caption);
    startTransition(async () => {
      try {
        await uploadInCourseAsset(termId, fd);
        toast.success("素材上传成功");
        setCaption("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "上传失败");
      }
    });
  }

  function handleGenerate(assetId: string) {
    startTransition(async () => {
      try {
        const result = await generateInCourseCopy(assetId);
        setGenerated(result.content);
        toast.success("即时文案已生成");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "生成失败");
      }
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        {canUpload && (
          <>
            <div className="space-y-1">
              <Label>素材类型</Label>
              <Select value={assetType} onValueChange={setAssetType}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="photo">现场照片</SelectItem>
                  <SelectItem value="story">学员故事</SelectItem>
                  <SelectItem value="highlight">课程金句</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>说明/故事</Label>
              <Textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={2}
              />
            </div>
            <div className="space-y-1">
              <Label>上传文件</Label>
              <Input type="file" accept="image/*" onChange={handleUpload} disabled={pending} />
            </div>
          </>
        )}
        <div className="space-y-2">
          <h3 className="font-medium">已上传素材</h3>
          {assets.map((a) => (
            <Card key={a.id}>
              <CardContent className="flex items-center justify-between p-3">
                <div>
                  <p className="text-sm font-medium">{a.assetType}</p>
                  <p className="text-xs text-muted-foreground">{a.caption || a.filePath}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => handleGenerate(a.id)} disabled={pending}>
                  生成文案
                </Button>
              </CardContent>
            </Card>
          ))}
          {assets.length === 0 && (
            <p className="text-sm text-muted-foreground">暂无课中素材</p>
          )}
        </div>
      </div>
      {generated && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <h3 className="font-medium">即时发布文案</h3>
            {Object.entries(generated).map(([k, v]) => (
              <div key={k}>
                <p className="whitespace-pre-wrap text-sm">{v}</p>
                <CopyButton text={v} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
