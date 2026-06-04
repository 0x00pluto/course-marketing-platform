import { Badge } from "@/components/ui/badge";
import type { ConfidenceLevel } from "@/lib/constants";

const VARIANT: Record<ConfidenceLevel, "default" | "secondary" | "destructive"> = {
  high: "default",
  medium: "secondary",
  low: "destructive",
};

const LABEL: Record<ConfidenceLevel, string> = {
  high: "高置信",
  medium: "中置信",
  low: "低置信",
};

export function ConfidenceBadge({ level }: { level: ConfidenceLevel | string }) {
  const l = (level in VARIANT ? level : "medium") as ConfidenceLevel;
  return <Badge variant={VARIANT[l]}>{LABEL[l]}</Badge>;
}
