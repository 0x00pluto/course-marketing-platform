import type {
  AIProvider,
  ContentGenerationResult,
  ExtractedField,
  PrivateCopyResult,
  RiskViolation,
  ScenePainResult,
  SellingPointResult,
} from "../types";
import { MockAIProvider } from "./mock";

async function chat(system: string, user: string): Promise<string> {
  const baseUrl = process.env.AI_BASE_URL || "https://api.openai.com/v1";
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL || "gpt-4o-mini",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.7,
    }),
  });
  if (!res.ok) throw new Error(`AI API error: ${res.status}`);
  const data = await res.json();
  return data.choices[0].message.content;
}

export class OpenAICompatibleProvider implements AIProvider {
  private fallback = new MockAIProvider();

  async extractStructured(
    fields: Record<string, string | undefined>,
    supplement?: string,
  ): Promise<ExtractedField[]> {
    try {
      const result = await chat(
        "你是课程信息结构化提取助手，返回 JSON 数组 [{fieldName,value,confidence}]",
        JSON.stringify({ fields, supplement }),
      );
      return JSON.parse(result);
    } catch {
      return this.fallback.extractStructured(fields, supplement);
    }
  }

  async extractSellingPoints(
    courseName: string,
    category: string,
    material: Record<string, string | undefined>,
  ): Promise<SellingPointResult[]> {
    try {
      const result = await chat(
        "提炼课程卖点，返回 JSON 数组 [{content,confidence}]",
        JSON.stringify({ courseName, category, material }),
      );
      return JSON.parse(result);
    } catch {
      return this.fallback.extractSellingPoints(courseName, category, material);
    }
  }

  async expandScenePain(
    audience: string,
    category: string,
    knowledge?: string,
  ): Promise<ScenePainResult> {
    try {
      const result = await chat(
        "展开场景痛点，返回 JSON {painPoints,suggestions}",
        JSON.stringify({ audience, category, knowledge }),
      );
      return JSON.parse(result);
    } catch {
      return this.fallback.expandScenePain(audience, category, knowledge);
    }
  }

  async generatePosterCopy(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult> {
    try {
      const result = await chat(
        "生成海报文案，返回 JSON {content:{headline,subheadline,cta,body}}",
        JSON.stringify(ctx),
      );
      return JSON.parse(result);
    } catch {
      return this.fallback.generatePosterCopy(ctx);
    }
  }

  async generateImagePrompt(ctx: Record<string, unknown>): Promise<string> {
    try {
      return await chat("生成 AI 作图提示词，只返回提示词文本", JSON.stringify(ctx));
    } catch {
      return this.fallback.generateImagePrompt(ctx);
    }
  }

  async generateMomentsCopy(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult> {
    try {
      const result = await chat(
        "生成朋友圈长中短文案，返回 JSON {content:{long,medium,short}}",
        JSON.stringify(ctx),
      );
      return JSON.parse(result);
    } catch {
      return this.fallback.generateMomentsCopy(ctx);
    }
  }

  async generateVideoScript(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult> {
    try {
      const result = await chat(
        "生成短视频分镜脚本，返回 JSON {content:{title,fullScript,scenes}}",
        JSON.stringify(ctx),
      );
      return JSON.parse(result);
    } catch {
      return this.fallback.generateVideoScript(ctx);
    }
  }

  async generatePrivateCopy(
    ctx: Record<string, unknown>,
  ): Promise<PrivateCopyResult> {
    try {
      const result = await chat(
        "生成私域话术，返回 JSON {association,versions:{long,medium,short},dm?}",
        JSON.stringify(ctx),
      );
      return JSON.parse(result);
    } catch {
      return this.fallback.generatePrivateCopy(ctx);
    }
  }

  async generateInCourseCopy(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult> {
    try {
      const result = await chat(
        "生成课中朋友圈文案，返回 JSON {content:{moments,short}}",
        JSON.stringify(ctx),
      );
      return JSON.parse(result);
    } catch {
      return this.fallback.generateInCourseCopy(ctx);
    }
  }

  async checkRisk(
    content: string,
    platform: string,
    rules: Array<{ pattern: string; description: string; severity: string }>,
  ): Promise<RiskViolation[]> {
    return this.fallback.checkRisk(content, platform, rules);
  }
}
