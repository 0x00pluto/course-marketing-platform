import { PHASE_TYPE_LABELS, type PhaseType } from "@/lib/constants";

export interface MarketingPhaseRow {
  phaseType: string;
  startDate: string;
  endDate: string;
}

export function getCurrentMarketingPhase(
  phases: MarketingPhaseRow[],
  date: string,
): PhaseType | null {
  const hit = phases.find((p) => date >= p.startDate && date <= p.endDate);
  return hit ? (hit.phaseType as PhaseType) : null;
}

export function getCurrentMarketingPhaseLabel(
  phases: MarketingPhaseRow[],
  date: string,
): string | null {
  const phase = getCurrentMarketingPhase(phases, date);
  return phase ? PHASE_TYPE_LABELS[phase] : null;
}
