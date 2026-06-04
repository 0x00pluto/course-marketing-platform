import { v4 as uuidv4 } from "uuid";
import bcrypt from "bcryptjs";
import { count, eq, like } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  personas,
  courseTerms,
  courseMaterials,
  sellingPoints,
  knowledgeEntries,
  promptTemplates,
  riskRules,
  courseTermAssignments,
} from "@/db/schema";
import type { UserRole } from "@/lib/constants";

const now = () => new Date().toISOString();

async function migrateLegacyEmails() {
  const legacy = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(like(users.email, "%@demo.com"));
  for (const u of legacy) {
    await db
      .update(users)
      .set({ email: u.email.replace("@demo.com", "@platform.cn") })
      .where(eq(users.id, u.id));
  }
  if (legacy.length > 0) {
    console.log(`已迁移 ${legacy.length} 个账号邮箱：@demo.com → @platform.cn`);
  }
}

async function seed() {
  await migrateLegacyEmails();

  const [{ value: userCount }] = await db.select({ value: count() }).from(users);
  if (userCount > 0) {
    console.log(`已有 ${userCount} 个用户，跳过 seed。`);
    return;
  }

  const passwordHash = await bcrypt.hash("123456", 10);

  const seedUsers: Array<{
    id: string;
    email: string;
    name: string;
    role: UserRole;
  }> = [
    { id: uuidv4(), email: "owner@platform.cn", name: "张负责人", role: "course_owner" },
    { id: uuidv4(), email: "marketer@platform.cn", name: "李营销", role: "marketer" },
    { id: uuidv4(), email: "sales@platform.cn", name: "王销售", role: "sales" },
    { id: uuidv4(), email: "pm@platform.cn", name: "赵经理", role: "pm" },
    { id: uuidv4(), email: "ops@platform.cn", name: "陈运营", role: "ops" },
    { id: uuidv4(), email: "admin@platform.cn", name: "刘管理", role: "admin" },
  ];

  for (const u of seedUsers) {
    await db.insert(users).values({
      ...u,
      passwordHash,
      createdAt: now(),
    });
  }

  const owner = seedUsers[0];
  const marketer = seedUsers[1];
  const sales = seedUsers[2];

  const officialPersonaId = uuidv4();
  const personalPersonaId = uuidv4();

  await db.insert(personas).values([
    {
      id: officialPersonaId,
      userId: marketer.id,
      name: "官方品牌号",
      accountType: "official",
      backgroundJson: JSON.stringify({
        role: "公司官方账号",
        style: "专业、权威、突出课程价值",
      }),
      isActive: true,
      createdAt: now(),
    },
    {
      id: personalPersonaId,
      userId: sales.id,
      name: "职场转型分享者",
      accountType: "personal",
      backgroundJson: JSON.stringify({
        role: "职业转型成功学员",
        style: "真实分享、利他推荐",
      }),
      isActive: true,
      createdAt: now(),
    },
  ]);

  const termId = uuidv4();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() + 30);
  const deadline = new Date(startDate);
  deadline.setDate(deadline.getDate() - 7);

  await db.insert(courseTerms).values({
    id: termId,
    category: "bootcamp",
    termLabel: "AI应用开发实训营 第3期",
    startDate: startDate.toISOString().split("T")[0],
    enrollmentDeadline: deadline.toISOString().split("T")[0],
    status: "pending_material",
    ownerId: owner.id,
    marketerId: marketer.id,
    workAccountUserId: marketer.id,
    targetAudiencesJson: JSON.stringify(["career_transition", "entrepreneur"]),
    createdAt: now(),
    updatedAt: now(),
  });

  await db.insert(courseTermAssignments).values({
    id: uuidv4(),
    courseTermId: termId,
    userId: sales.id,
    createdAt: now(),
  });

  await db.insert(knowledgeEntries).values([
    {
      id: uuidv4(),
      title: "职业转型期 AI 学习痛点",
      scenario: "30-40岁职场人希望转型 AI 方向",
      painPoints:
        "担心年龄大学不会、不确定 AI 能否带来收入、时间有限难以坚持、怕踩坑选错课程",
      experience:
        "强调项目实战和就业导向，用往期学员转型案例建立信任，突出「3个月可上手」的学习路径",
      createdById: seedUsers[4].id,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: uuidv4(),
      title: "创业者 AI 提效场景",
      scenario: "中小企业主希望用 AI 降本增效",
      painPoints:
        "不懂技术、担心投入产出比、需要快速落地而非纯理论",
      experience:
        "突出「即学即用」的 AI 工具链和业务流程改造案例，用 ROI 数据说话",
      createdById: seedUsers[4].id,
      createdAt: now(),
      updatedAt: now(),
    },
  ]);

  await db.insert(promptTemplates).values([
    {
      id: uuidv4(),
      name: "海报作图提示词-通用",
      category: "poster",
      materialType: "poster",
      templateText:
        "设计一张{course_category}课程海报，主标题「{course_name}」，核心卖点：{selling_points}，目标用户：{target_audience}，风格现代专业，配色以蓝绿为主，留白充足，适合微信朋友圈传播",
      createdById: seedUsers[4].id,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: uuidv4(),
      name: "短视频分镜-抖音风格",
      category: "video",
      materialType: "video",
      templateText:
        "为{course_name}制作15-30秒抖音短视频，开场3秒抓注意力，中间展示课程亮点和学员反馈，结尾引导私信咨询，节奏快、字幕大",
      createdById: seedUsers[4].id,
      createdAt: now(),
      updatedAt: now(),
    },
  ]);

  await db.insert(riskRules).values([
    {
      id: uuidv4(),
      platform: "douyin",
      pattern: "保证.*收入|100%.*就业",
      description: "不得使用绝对化收入/就业承诺",
      severity: "error",
    },
    {
      id: uuidv4(),
      platform: "douyin",
      pattern: "最好|第一|唯一",
      description: "避免绝对化用语",
      severity: "warning",
    },
    {
      id: uuidv4(),
      platform: "xiaohongshu",
      pattern: "国家级|最高级",
      description: "违反广告法极限词",
      severity: "error",
    },
    {
      id: uuidv4(),
      platform: "channels",
      pattern: "稳赚|包过",
      description: "虚假承诺类用语",
      severity: "error",
    },
  ]);

  console.log("Seed completed. Default login password: 123456");
  for (const u of seedUsers) {
    console.log(`  ${u.role}: ${u.email}`);
  }
  console.log(`  Course term: ${termId}`);
}

seed().catch(console.error);
