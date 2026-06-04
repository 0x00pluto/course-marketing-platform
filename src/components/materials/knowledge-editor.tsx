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
import { saveKnowledgeEntry, deleteKnowledgeEntry } from "@/actions/course.actions";
import { toast } from "sonner";

interface Entry {
  id: string;
  title: string;
  scenario: string;
  painPoints: string;
  experience: string;
}

export function KnowledgeEditor({
  entries,
  canEdit,
}: {
  entries: Entry[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Entry>>({});

  function handleSave() {
    if (!form.title) return;
    startTransition(async () => {
      try {
        await saveKnowledgeEntry({
          id: form.id,
          title: form.title!,
          scenario: form.scenario || "",
          painPoints: form.painPoints || "",
          experience: form.experience || "",
        });
        toast.success("已保存");
        setOpen(false);
        setForm({});
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "保存失败");
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteKnowledgeEntry(id);
      toast.success("已删除");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {canEdit && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setForm({})}>新增条目</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{form.id ? "编辑" : "新增"}知识库条目</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              {[
                { key: "title", label: "标题" },
                { key: "scenario", label: "场景" },
                { key: "painPoints", label: "痛点" },
                { key: "experience", label: "经验" },
              ].map((f) => (
                <div key={f.key} className="space-y-1">
                  <Label>{f.label}</Label>
                  {f.key === "painPoints" || f.key === "experience" ? (
                    <Textarea
                      value={(form as Record<string, string>)[f.key] || ""}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      rows={3}
                    />
                  ) : (
                    <Input
                      value={(form as Record<string, string>)[f.key] || ""}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    />
                  )}
                </div>
              ))}
              <Button onClick={handleSave} disabled={pending}>保存</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>标题</TableHead>
            <TableHead>场景</TableHead>
            <TableHead>痛点</TableHead>
            {canEdit && <TableHead>操作</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((e) => (
            <TableRow key={e.id}>
              <TableCell className="font-medium">{e.title}</TableCell>
              <TableCell className="max-w-xs truncate">{e.scenario}</TableCell>
              <TableCell className="max-w-xs truncate">{e.painPoints}</TableCell>
              {canEdit && (
                <TableCell>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => { setForm(e); setOpen(true); }}
                  >
                    编辑
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(e.id)}
                    disabled={pending}
                  >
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
