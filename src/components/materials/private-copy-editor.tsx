"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CopyButton } from "@/components/ai/copy-button";
import {
  generatePrivateCopy,
  uploadPrivateCopyImage,
} from "@/actions/course.actions";
import { getPublicPath } from "@/lib/storage/public-path";
import { toast } from "sonner";

interface Persona {
  id: string;
  name: string;
  accountType: string;
}

interface Poster {
  id: string;
  contentJson: string;
}

export function PrivateCopyEditor({
  termId,
  personas,
  posters,
}: {
  termId: string;
  personas: Persona[];
  posters: Poster[];
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [personaId, setPersonaId] = useState(personas[0]?.id || "");
  const [posterId, setPosterId] = useState(posters[0]?.id || "");
  const [scopeNote, setScopeNote] = useState("");
  const [copyType, setCopyType] = useState("moments");
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [result, setResult] = useState<{
    association: string;
    versions: { long: string; medium: string; short: string };
    dm?: string;
  } | null>(null);

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    startTransition(async () => {
      try {
        const path = await uploadPrivateCopyImage(termId, fd);
        setImagePath(path);
        setPosterId("");
        toast.success("图片已上传");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "上传失败");
      }
    });
  }

  function handleGenerate() {
    startTransition(async () => {
      try {
        const res = await generatePrivateCopy({
          termId,
          personaId,
          posterContentId: posterId || undefined,
          imagePath: imagePath || undefined,
          scopeNote,
          copyType,
        });
        setResult(res);
        toast.success("话术生成完成");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "生成失败");
      }
    });
  }

  const posterContent = posters.find((p) => p.id === posterId);
  const posterText = posterContent
    ? Object.values(JSON.parse(posterContent.contentJson)).join("\n")
    : "";

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="space-y-1">
          <Label>选择人设</Label>
          <Select value={personaId} onValueChange={setPersonaId}>
            <SelectTrigger>
              <SelectValue placeholder="选择人设" />
            </SelectTrigger>
            <SelectContent>
              {personas.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name} ({p.accountType === "official" ? "官方" : "私人"})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>关联海报</Label>
          <Select value={posterId} onValueChange={setPosterId}>
            <SelectTrigger>
              <SelectValue placeholder="从物料库选择海报" />
            </SelectTrigger>
            <SelectContent>
              {posters.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  海报 #{p.id.slice(0, 8)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {posterText && (
            <Card className="mt-2">
              <CardContent className="p-3 text-sm text-muted-foreground">
                {posterText}
              </CardContent>
            </Card>
          )}
        </div>
        <div className="space-y-1">
          <Label>或上传图片</Label>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageChange}
          />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              disabled={pending}
            >
              选择图片
            </Button>
            {imagePath && (
              <span className="text-xs text-muted-foreground">已上传参考图</span>
            )}
          </div>
          {imagePath && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={getPublicPath(imagePath)}
              alt="上传的参考图"
              className="mt-2 max-h-40 rounded-md border object-cover"
            />
          )}
        </div>
        <div className="space-y-1">
          <Label>文案范围说明</Label>
          <Textarea
            value={scopeNote}
            onChange={(e) => setScopeNote(e.target.value)}
            placeholder="可选：说明期望的文案重点..."
            rows={2}
          />
        </div>
        <div className="space-y-1">
          <Label>生成类型</Label>
          <Select value={copyType} onValueChange={setCopyType}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="moments">朋友圈文案</SelectItem>
              <SelectItem value="dm">一对一私信</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          onClick={handleGenerate}
          disabled={pending || !personaId || (!posterId && !imagePath)}
        >
          生成话术
        </Button>
      </div>

      {result && (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">人设×课程关联</p>
              <p className="mt-1 text-sm">{result.association}</p>
            </CardContent>
          </Card>
          {copyType === "dm" && result.dm ? (
            <Card>
              <CardContent className="space-y-2 p-4">
                <p className="text-sm font-medium">私信文案</p>
                <p className="whitespace-pre-wrap text-sm">{result.dm}</p>
                <CopyButton text={result.dm} />
              </CardContent>
            </Card>
          ) : (
            <Tabs defaultValue="long">
              <TabsList>
                <TabsTrigger value="long">长版</TabsTrigger>
                <TabsTrigger value="medium">中版</TabsTrigger>
                <TabsTrigger value="short">短版</TabsTrigger>
              </TabsList>
              {(["long", "medium", "short"] as const).map((v) => (
                <TabsContent key={v} value={v}>
                  <Card>
                    <CardContent className="space-y-2 p-4">
                      <p className="whitespace-pre-wrap text-sm">{result.versions[v]}</p>
                      <CopyButton text={result.versions[v]} />
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>
          )}
        </div>
      )}
    </div>
  );
}
