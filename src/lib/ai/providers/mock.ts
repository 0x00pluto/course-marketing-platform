import {
  COURSE_CATEGORY_LABELS,
  TARGET_AUDIENCE_LABELS,
  type CourseCategory,
  type TargetAudience,
} from "@/lib/constants";
import { OpenAICompatibleProvider } from "./openai-compatible";
import type {
  AIProvider,
  ContentGenerationResult,
  ExtractedField,
  PrivateCopyResult,
  RiskViolation,
  ScenePainResult,
  SellingPointResult,
} from "../types";

const CATEGORY_SELLING_POINTS: Record<CourseCategory, string[]> = {
  bootcamp: [
    "3个月项目实战，从零到独立开发 AI 应用",
    "导师 1v1 代码 Review，确保真正掌握",
    "结业项目可直接写入简历，助力职业转型",
    "小班制 15 人，确保每位学员获得充分指导",
  ],
  public_class: [
    "行业大咖亲授，体系化 AI 认知升级",
    "一次报名，终身回放，随时复习巩固",
    "适合零基础入门，无需编程背景",
  ],
  skill_class: [
    "聚焦单一技能深度突破，即学即用",
    "配套实战练习题库，巩固学习效果",
    "学完即可应用于当前工作场景",
  ],
  enterprise_class: [
    "量身定制企业 AI 转型方案",
    "上门/线上灵活授课，不影响业务",
    "课后 30 天答疑支持，确保落地",
  ],
  custom: [
    "根据企业需求定制课程大纲",
    "灵活排期，支持分批培训",
    "提供训后效果评估报告",
  ],
};

function confidenceFor(field: string, value?: string): "high" | "medium" | "low" {
  if (!value || value.trim().length === 0) return "low";
  if (["courseOutline", "teacherIntro"].includes(field) && value.length < 20)
    return "medium";
  return "high";
}

export class MockAIProvider implements AIProvider {
  async extractStructured(
    fields: Record<string, string | undefined>,
    supplement?: string,
  ): Promise<ExtractedField[]> {
    const enhancements: Record<string, string> = {
      courseName: fields.courseName || "AI 应用开发实训营",
      coursePrice: fields.coursePrice || "¥9,800",
      courseOutline:
        fields.courseOutline ||
        "模块一：AI 基础与 Prompt 工程\n模块二：LLM 应用开发\n模块三：RAG 与知识库\n模块四：Agent 开发实战\n模块五：结业项目答辩",
      teacherIntro:
        fields.teacherIntro ||
        "李明，10年软件架构经验，前大厂 AI 团队 Tech Lead，培训学员 2000+",
      courseHighlights:
        fields.courseHighlights ||
        "项目驱动教学、导师 1v1 辅导、结业推荐就业",
      targetStudents:
        fields.targetStudents ||
        "希望转型 AI 方向的职场人、创业者、技术爱好者",
    };

    const result: ExtractedField[] = [];
    for (const [key, fallback] of Object.entries(enhancements)) {
      const value = fields[key] || fallback;
      result.push({
        fieldName: key,
        value,
        confidence: fields[key]
          ? confidenceFor(key, fields[key])
          : supplement
            ? "medium"
            : "low",
      });
    }
    if (supplement) {
      result.push({
        fieldName: "supplementInsight",
        value: `从补充材料中提取：${supplement.slice(0, 100)}...`,
        confidence: "medium",
      });
    }
    return result;
  }

  async extractSellingPoints(
    courseName: string,
    category: string,
    material: Record<string, string | undefined>,
  ): Promise<SellingPointResult[]> {
    const points =
      CATEGORY_SELLING_POINTS[category as CourseCategory] ||
      CATEGORY_SELLING_POINTS.bootcamp;
    return points.map((content, i) => ({
      content: content.replace("AI 应用", courseName.replace(/实训营.*/, "").trim() || "AI"),
      confidence: i < 2 ? "high" : ("medium" as const),
    }));
  }

  async expandScenePain(
    audience: string,
    category: string,
    knowledge?: string,
  ): Promise<ScenePainResult> {
    const label =
      TARGET_AUDIENCE_LABELS[audience as TargetAudience] || audience;
    const catLabel =
      COURSE_CATEGORY_LABELS[category as CourseCategory] || category;

    return {
      painPoints: `【${label}】在考虑${catLabel}时常面临：时间成本高、不确定学习效果、担心踩坑选错方向、缺乏同行交流。${knowledge ? `\n\n运营经验参考：${knowledge.slice(0, 200)}` : ""}`,
      suggestions: `建议从「真实案例+可量化成果」切入，用${label}熟悉的语言描述痛点，避免技术术语堆砌。`,
    };
  }

  async generatePosterCopy(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult> {
    const name = (ctx.courseName as string) || "AI 实训营";
    const points = (ctx.sellingPoints as string[]) || [];
    return {
      content: {
        headline: `${name}`,
        subheadline: points[0] || "零基础到独立开发，3个月实战蜕变",
        cta: "限额招生 · 立即咨询",
        body: points.slice(0, 3).join(" | "),
      },
    };
  }

  async generateImagePrompt(ctx: Record<string, unknown>): Promise<string> {
    const name = (ctx.courseName as string) || "AI 实训营";
    const points = ((ctx.sellingPoints as string[]) || []).join("、");
    return `设计一张现代简约风格的课程营销海报。主标题「${name}」，副标题突出：${points || "AI实战 · 项目驱动"}。目标受众：职场转型者。配色：蓝绿渐变，白色背景，科技感但不冰冷。布局：左侧文字右侧抽象 AI 图形元素。适合微信朋友圈 4:5 比例。`;
  }

  async generateMomentsCopy(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult> {
    const name = (ctx.courseName as string) || "AI 实训营";
    const channel = (ctx.channel as string) || "wechat";
    const pain = (ctx.painPoints as string) || "想转型 AI 但不知从何学起";
    const note = ctx.userNote ? `\n\n【补充】${String(ctx.userNote).slice(0, 200)}` : "";

    const longBase = `最近很多朋友问我 AI 怎么学才真正有用 🤔\n\n${name} 是我见过比较务实的一个选择：项目实战 + 导师辅导。${pain}${note}`;
    const mediumBase = `${name} 开始招生了 🎉 适合想认真学 AI 的朋友。`;
    const shortBase = `${name} 招生中！想转型 AI 的冲 🚀`;

    const byChannel: Record<string, { long: string; medium: string; short: string; hook?: string }> = {
      douyin: {
        hook: "3秒告诉你为什么这门课不一样",
        long: `【抖音口播风】${longBase}\n\n评论「AI」领资料 👇`,
        medium: `【15秒种草】${mediumBase} 评论区见`,
        short: shortBase,
      },
      xiaohongshu: {
        long: `✨ ${name} 学习笔记分享\n\n${longBase}\n\n#AI学习 #职场转型 #干货分享`,
        medium: `📒 ${mediumBase}\n适合收藏慢慢看～`,
        short: `${name} 值得码住 ✨`,
      },
      shipinhao: {
        long: `${longBase}\n\n微信视频号适合稍正式语气，强调师资与成果案例。`,
        medium: `${mediumBase} 欢迎转发给需要的朋友。`,
        short: `${name} 推荐 ⭐`,
      },
      wechat: {
        long: `${longBase}\n\n#AI学习 #职业转型`,
        medium: mediumBase,
        short: shortBase,
      },
    };

    const style = byChannel[channel] || byChannel.wechat;
    return { content: style };
  }

  async generateVideoScript(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult> {
    const name = (ctx.courseName as string) || "AI 实训营";
    const channel = (ctx.channel as string) || "douyin";
    const note = ctx.userNote ? `\n（参考意见：${String(ctx.userNote).slice(0, 120)}）` : "";

    const douyinScenes = [
      { time: "0-3s", visual: "博主面对镜头", dialogue: "学 AI 3 个月真能转型吗？" },
      { time: "3-8s", visual: "课程界面/代码截图", dialogue: `${name}，5 个实战项目${note}` },
      { time: "8-12s", visual: "学员作品展示", dialogue: "往期学员已入职 AI 岗位" },
      { time: "12-15s", visual: "报名信息", dialogue: "评论「AI」获取详情" },
    ];
    const xhsScenes = [
      { time: "0-5s", visual: "学习桌面氛围感", dialogue: "分享我的 AI 学习路径" },
      { time: "5-15s", visual: "课程大纲卡片", dialogue: `${name} 模块清晰，适合系统学习${note}` },
      { time: "15-25s", visual: "笔记截图", dialogue: "每章都有作业，不是看完就忘" },
    ];
    const scenes = channel === "xiaohongshu" ? xhsScenes : douyinScenes;

    return {
      content: {
        title: `${name} - ${channel === "xiaohongshu" ? "小红书种草" : channel === "shipinhao" ? "视频号介绍" : "抖音短视频"}`,
        scenes: JSON.stringify(scenes),
        fullScript: `[${channel}] ${name} 完整脚本${note}\n开场钩子 → 痛点 → 课程亮点 → 行动引导`,
      },
    };
  }

  async generatePrivateCopy(
    ctx: Record<string, unknown>,
  ): Promise<PrivateCopyResult> {
    const name = (ctx.courseName as string) || "AI 实训营";
    const accountType = (ctx.accountType as string) || "personal";
    const posterText = (ctx.posterText as string) || "";
    const scopeNote = (ctx.scopeNote as string) || "";
    const copyType = (ctx.copyType as string) || "moments";
    const imageNote = ctx.imagePath
      ? "用户上传了参考图片，请结合图片场景生成更贴合的文案。"
      : "";

    const dmOfficial = `您好！感谢关注 ${name} 📩\n\n${posterText ? `课程亮点：${posterText}\n\n` : ""}我们是官方招生团队，可为您详细介绍：\n• 5 大实战模块，项目驱动\n• 导师 1v1 代码 Review\n• 限额 15 人小班\n\n${scopeNote ? `您提到：${scopeNote}\n\n` : ""}方便的话回复您的背景，我帮您评估是否适合 👇`;

    const dmPersonal = `你好！看到你对 AI 学习感兴趣 😊\n\n${name} 我研究了一下，比较适合想认真转型的人：5 个实战模块 + 导师 1v1 辅导。${imageNote}\n\n${scopeNote ? `补充说明：${scopeNote}\n\n` : ""}你目前是什么背景？我可以帮你看看是否适合 👇`;

    if (copyType === "dm") {
      const dm = accountType === "official" ? dmOfficial : dmPersonal;
      return {
        association:
          accountType === "official"
            ? `官方私信：以课程顾问身份一对一解答${name}报名咨询。`
            : `私人私信：以朋友身份了解对方背景后推荐${name}。`,
        versions: { long: dm, medium: dm, short: dm.slice(0, 120) },
        dm,
      };
    }

    if (accountType === "official") {
      return {
        association: `作为官方账号，我将${name}与品牌专业形象关联，突出课程权威性与就业保障。${imageNote}`,
        versions: {
          long: `📢 ${name} 第3期正式开放报名！\n\n${posterText ? `核心亮点：${posterText}\n\n` : ""}✨ 5 大实战模块，从 0 到 1 掌握 AI 应用开发\n✨ 资深导师 1v1 代码 Review\n✨ 结业项目推荐就业\n\n${scopeNote ? `${scopeNote}\n\n` : ""}限额 15 人，报满即止。详情私信咨询 👇`,
          medium: `${name} 招生中！项目实战 + 导师辅导，限额 15 人。私信了解详情 📩`,
          short: `${name} 开放报名 🎉 实战项目驱动，私信咨询`,
        },
      };
    }

    return {
      association: `作为职场转型分享者，我将${name}与我的学习成长经历关联，以真实体验推荐。${imageNote}`,
      versions: {
        long: `分享一个我最近深入了解的学习项目 💡\n\n${name}——说实话，之前我也犹豫要不要报，研究了一下发现几个亮点：\n\n1️⃣ 不是纯理论，每个模块都有项目要做\n2️⃣ 导师真的会 Review 你的代码\n3️⃣ 往期学员转型案例很真实\n\n${posterText ? `\n海报上的信息：${posterText}\n` : ""}${scopeNote ? `\n${scopeNote}\n` : ""}\n如果你也在考虑 AI 方向，可以了解一下。不是广告，是真的觉得不错 🙌`,
        medium: `最近在了解 ${name}，项目实战为主，不是那种看完就忘的课。有同样想法的朋友可以聊聊～`,
        short: `${name} 看起来不错，项目实战型，有兴趣的私我 👋`,
      },
      dm: dmPersonal,
    };
  }

  async generateInCourseCopy(
    ctx: Record<string, unknown>,
  ): Promise<ContentGenerationResult> {
    const assetType = (ctx.assetType as string) || "photo";
    const caption = (ctx.caption as string) || "";
    const name = (ctx.courseName as string) || "AI 实训营";

    const templates: Record<string, string> = {
      photo: `📸 ${name} 现场直击！\n学员们正在专注做项目，氛围超好 🔥\n${caption ? `\n${caption}` : ""}\n#AI实训 #学习打卡`,
      story: `💬 学员故事\n"${caption || "学了 2 周已经能独立做 RAG 应用了，超出预期！"}"\n—— ${name} 学员真实反馈`,
      highlight: `✨ 金句时刻\n"${caption || "代码写出来跑通的那一刻，所有的坚持都值了"}"\n#${name}`,
    };

    return {
      content: {
        moments: templates[assetType] || templates.photo,
        short: `${name} 进行中 🔥 ${caption?.slice(0, 30) || "学员实战现场"}`,
      },
    };
  }

  async checkRisk(
    content: string,
    platform: string,
    rules: Array<{ pattern: string; description: string; severity: string; platform?: string }>,
  ): Promise<RiskViolation[]> {
    const violations: RiskViolation[] = [];
    const platformRules = rules.filter(
      (r) => !r.platform || r.platform === platform,
    );

    for (const rule of platformRules.length ? platformRules : rules) {
      try {
        const regex = new RegExp(rule.pattern, "gi");
        const match = content.match(regex);
        if (match) {
          violations.push({
            pattern: rule.pattern,
            description: rule.description,
            severity: rule.severity as "error" | "warning",
            matchedText: match[0],
          });
        }
      } catch {
        // skip invalid patterns
      }
    }
    return violations;
  }
}

export function getAIProvider(): AIProvider {
  if (process.env.AI_PROVIDER === "openai" && process.env.AI_API_KEY) {
    return new OpenAICompatibleProvider();
  }
  return new MockAIProvider();
}
