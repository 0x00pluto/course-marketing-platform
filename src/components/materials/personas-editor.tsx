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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { savePersona, switchPersona, deletePersona } from "@/actions/course.actions";
import { toast } from "sonner";

interface Persona {
  id: string;
  name: string;
  accountType: string;
  backgroundJson: string;
  isActive: boolean;
}

export function PersonasEditor({
  personas,
  canEdit = true,
}: {
  personas: Persona[];
  canEdit?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [accountType, setAccountType] = useState("personal");
  const [background, setBackground] = useState("");

  function handleSave() {
    startTransition(async () => {
      try {
        await savePersona({
          name,
          accountType,
          background: { description: background },
        });
        toast.success("人设已保存");
        setOpen(false);
        setName("");
        setBackground("");
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "保存失败");
      }
    });
  }

  function handleSwitch(id: string) {
    startTransition(async () => {
      await switchPersona(id);
      toast.success("已切换人设");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {canEdit && (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button>新建人设</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建人设背景</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>名称</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="如：职场转型分享者" />
            </div>
            <div className="space-y-1">
              <Label>账号类型</Label>
              <Select value={accountType} onValueChange={setAccountType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="official">官方账号</SelectItem>
                  <SelectItem value="personal">私人账号</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>身份背景</Label>
              <Textarea
                value={background}
                onChange={(e) => setBackground(e.target.value)}
                placeholder="职业、表达风格、专业领域..."
                rows={3}
              />
            </div>
            <Button onClick={handleSave} disabled={pending}>保存</Button>
          </div>
        </DialogContent>
      </Dialog>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {personas.map((p) => {
          const bg = JSON.parse(p.backgroundJson);
          return (
            <Card key={p.id} className={p.isActive ? "ring-2 ring-primary" : ""}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{p.name}</p>
                  <div className="flex gap-1">
                    {p.isActive && <Badge>当前</Badge>}
                    <Badge variant="outline">
                      {p.accountType === "official" ? "官方" : "私人"}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{bg.description}</p>
                <div className="flex gap-2">
                  {canEdit && !p.isActive && (
                    <Button size="sm" variant="outline" onClick={() => handleSwitch(p.id)} disabled={pending}>
                      切换
                    </Button>
                  )}
                  {canEdit && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      startTransition(async () => {
                        await deletePersona(p.id);
                        router.refresh();
                      });
                    }}
                  >
                    删除
                  </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
