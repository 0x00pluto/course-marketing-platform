"use client";

import { CopyButton } from "@/components/ai/copy-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MATERIAL_TYPE_LABELS, type MaterialType } from "@/lib/constants";

interface LibraryItem {
  id: string;
  step: string;
  materialType: string;
  contentJson: string;
  promptText: string | null;
  previewText: string;
}

export function MaterialLibrary({ items }: { items: LibraryItem[] }) {
  if (items.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        暂无已生成物料，请先在「规划生成」中完成内容生成
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {items.map((item) => {
        const content = JSON.parse(item.contentJson) as Record<string, string>;
        const isPoster = item.materialType === "poster" && item.step === "poster_copy";

        return (
          <Card key={item.id}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm">
                <span>
                  {MATERIAL_TYPE_LABELS[item.materialType as MaterialType]} · {item.step}
                </span>
                <Badge variant="outline">已生成</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {isPoster && (
                <div className="flex aspect-[4/5] items-center justify-center rounded-md border bg-gradient-to-br from-blue-50 to-emerald-50 p-4 text-center">
                  <div>
                    <p className="text-lg font-bold">{content.headline || "海报预览"}</p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {content.subheadline || content.body || item.previewText}
                    </p>
                    <p className="mt-3 text-xs font-medium text-primary">
                      {content.cta || "立即咨询"}
                    </p>
                  </div>
                </div>
              )}
              {!isPoster && (
                <p className="line-clamp-6 whitespace-pre-wrap text-sm">
                  {item.previewText}
                </p>
              )}
              {item.promptText && (
                <div>
                  <p className="mb-1 text-xs font-medium text-muted-foreground">作图提示词</p>
                  <p className="line-clamp-3 text-xs">{item.promptText}</p>
                  <CopyButton text={item.promptText} />
                </div>
              )}
              <CopyButton text={item.previewText} />
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
