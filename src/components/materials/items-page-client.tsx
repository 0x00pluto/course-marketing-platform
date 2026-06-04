"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ItemsEditor } from "@/components/materials/items-editor";
import { MaterialLibrary } from "@/components/materials/material-library";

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

interface LibraryItem {
  id: string;
  step: string;
  materialType: string;
  contentJson: string;
  promptText: string | null;
  previewText: string;
}

export function ItemsPageClient({
  termId,
  plan,
  items,
  sellingPoints,
  targetAudiences,
  library,
  canEdit,
}: {
  termId: string;
  plan: { id: string; confirmedAt: string | null } | null;
  items: PlanItem[];
  sellingPoints: SellingPoint[];
  targetAudiences: string[];
  library: LibraryItem[];
  canEdit: boolean;
}) {
  return (
    <Tabs defaultValue="generate">
      <TabsList>
        <TabsTrigger value="generate">规划生成</TabsTrigger>
        <TabsTrigger value="library">物料库 ({library.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="generate" className="mt-4">
        <ItemsEditor
          termId={termId}
          plan={plan}
          items={items}
          sellingPoints={sellingPoints}
          targetAudiences={targetAudiences}
          canEdit={canEdit}
        />
      </TabsContent>
      <TabsContent value="library" className="mt-4">
        <MaterialLibrary items={library} />
      </TabsContent>
    </Tabs>
  );
}
