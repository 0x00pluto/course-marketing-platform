export interface ExtractedField {
  fieldName: string;
  value: string;
  confidence: "high" | "medium" | "low";
}

export interface SellingPointResult {
  content: string;
  confidence: "high" | "medium" | "low";
}

export interface ScenePainResult {
  painPoints: string;
  suggestions: string;
}

export interface ContentGenerationResult {
  content: Record<string, string>;
  promptText?: string;
}

export interface PrivateCopyResult {
  association: string;
  versions: { long: string; medium: string; short: string };
  dm?: string;
}

export interface RiskViolation {
  pattern: string;
  description: string;
  severity: "error" | "warning";
  matchedText: string;
}

export interface AIProvider {
  extractStructured(
    fields: Record<string, string | undefined>,
    supplement?: string,
  ): Promise<ExtractedField[]>;
  extractSellingPoints(
    courseName: string,
    category: string,
    material: Record<string, string | undefined>,
  ): Promise<SellingPointResult[]>;
  expandScenePain(
    audience: string,
    category: string,
    knowledge?: string,
  ): Promise<ScenePainResult>;
  generatePosterCopy(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult>;
  generateImagePrompt(ctx: Record<string, unknown>): Promise<string>;
  generateMomentsCopy(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult>;
  generateVideoScript(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult>;
  generatePrivateCopy(
    ctx: Record<string, unknown>,
  ): Promise<PrivateCopyResult>;
  generateInCourseCopy(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult>;
  checkRisk(
    content: string,
    platform: string,
    rules: Array<{ pattern: string; description: string; severity: string; platform?: string }>,
  ): Promise<RiskViolation[]>;
}
