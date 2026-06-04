"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { savePromptTemplate, deletePromptTemplate } from "@/actions/course.actions";
import { toast } from "sonner";

interface Template {
  id: string;
  name: string;
  category: string;
  materialType: string | null;
  templateText: string;
}

export function PromptTemplateEditor({
  templates,
  canEdit,
}: {
  templates: Template[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Template>>({});

  function handleSave() {
    if (!form.name || !form.templateText) return;
    startTransition(async () => {
      try {
        await savePromptTemplate({
          id: form.id,
          name: form.name!,
          category: form.category || "general",
          materialType: form.materialType || undefined,
          templateText: form.templateText!,
        });
        toast.success("模板已保存");
        setOpen(false);
        setForm({});
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "保存失败");
      }
    });
  }

  return (
    <div className="space-y-4">
      {canEdit && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setForm({})}>新增模板</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{form.id ? "编辑" : "新增"}提示词模板</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>名称</Label>
                <Input
                  value={form.name || ""}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>分类</Label>
                <Input
                  value={form.category || ""}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>模板内容</Label>
                <Textarea
                  value={form.templateText || ""}
                  onChange={(e) => setForm({ ...form, templateText: e.target.value })}
                  rows={6}
                />
              </div>
              <Button onClick={handleSave} disabled={pending}>保存</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>名称</TableHead>
            <TableHead>分类</TableHead>
            <TableHead>内容预览</TableHead>
            {canEdit && <TableHead>操作</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {templates.map((t) => (
            <TableRow key={t.id}>
              <TableCell className="font-medium">{t.name}</TableCell>
              <TableCell>{t.category}</TableCell>
              <TableCell className="max-w-md truncate text-muted-foreground">
                {t.templateText}
              </TableCell>
              {canEdit && (
                <TableCell>
                  <Button size="sm" variant="ghost" onClick={() => { setForm(t); setOpen(true); }}>
                    编辑
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => {
                    startTransition(async () => {
                      await deletePromptTemplate(t.id);
                      router.refresh();
                    });
                  }}>
                    删除
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
