export const USER_ROLES = [
  "course_owner",
  "marketer",
  "sales",
  "pm",
  "ops",
  "admin",
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  course_owner: "课程负责人",
  marketer: "营销人员",
  sales: "销售人员",
  pm: "项目经理",
  ops: "运营人员",
  admin: "管理人员",
};

export const COURSE_CATEGORIES = [
  "public_class",
  "skill_class",
  "enterprise_class",
  "bootcamp",
  "custom",
] as const;

export type CourseCategory = (typeof COURSE_CATEGORIES)[number];

export const COURSE_CATEGORY_LABELS: Record<CourseCategory, string> = {
  public_class: "公开课",
  skill_class: "技能课",
  enterprise_class: "企业课",
  bootcamp: "实训营",
  custom: "定制类",
};

export const TARGET_AUDIENCES = [
  "college_student",
  "full_time_mom",
  "career_transition",
  "entrepreneur",
  "executive",
] as const;

export type TargetAudience = (typeof TARGET_AUDIENCES)[number];

export const TARGET_AUDIENCE_LABELS: Record<TargetAudience, string> = {
  college_student: "大学生",
  full_time_mom: "全职妈妈",
  career_transition: "职业转型期",
  entrepreneur: "创业者",
  executive: "企业中高管",
};

export const COURSE_TERM_STATUSES = [
  "pending_material",
  "material_submitted",
  "material_confirmed",
  "calendar_draft",
  "calendar_published",
  "in_progress",
  "in_course",
  "after_course",
  "reviewing",
  "closed",
] as const;

export type CourseTermStatus = (typeof COURSE_TERM_STATUSES)[number];

export const COURSE_TERM_STATUS_LABELS: Record<CourseTermStatus, string> = {
  pending_material: "待上传素材",
  material_submitted: "素材已提交",
  material_confirmed: "素材已确认",
  calendar_draft: "日历草稿",
  calendar_published: "日历已发布",
  in_progress: "营销进行中",
  in_course: "课中阶段",
  after_course: "课后阶段",
  reviewing: "复盘中",
  closed: "已结项",
};

export const PHASE_TYPES = [
  "preheat",
  "intensive",
  "countdown",
  "in_course",
  "after",
] as const;

export type PhaseType = (typeof PHASE_TYPES)[number];

export const PHASE_TYPE_LABELS: Record<PhaseType, string> = {
  preheat: "预热期",
  intensive: "密集宣传期",
  countdown: "倒计时阶段",
  in_course: "课中阶段",
  after: "课后宣传期",
};

export const MATERIAL_TYPES = ["poster", "moments", "video"] as const;
export type MaterialType = (typeof MATERIAL_TYPES)[number];

export const MATERIAL_TYPE_LABELS: Record<MaterialType, string> = {
  poster: "海报",
  moments: "朋友圈文案",
  video: "短视频",
};

export const PLATFORMS = ["douyin", "xiaohongshu", "channels", "wechat"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABELS: Record<Platform, string> = {
  douyin: "抖音",
  xiaohongshu: "小红书",
  channels: "视频号",
  wechat: "微信朋友圈",
};

export const CONFIDENCE_LEVELS = ["high", "medium", "low"] as const;
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];

export const EFFECT_RATINGS = ["high", "medium", "low"] as const;
export type EffectRating = (typeof EFFECT_RATINGS)[number];

export const ACCOUNT_TYPES = ["official", "personal"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const DEFAULT_MATERIAL_COUNTS: Record<
  CourseCategory,
  Record<MaterialType, number>
> = {
  public_class: { poster: 3, moments: 5, video: 2 },
  skill_class: { poster: 2, moments: 4, video: 3 },
  enterprise_class: { poster: 2, moments: 3, video: 1 },
  bootcamp: { poster: 4, moments: 6, video: 4 },
  custom: { poster: 2, moments: 3, video: 2 },
};
