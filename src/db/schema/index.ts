import { relations } from "drizzle-orm";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(),
  createdAt: text("created_at").notNull(),
});

export const personas = sqliteTable("personas", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  accountType: text("account_type").notNull(),
  backgroundJson: text("background_json").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});

export const courseTerms = sqliteTable("course_terms", {
  id: text("id").primaryKey(),
  category: text("category").notNull(),
  termLabel: text("term_label").notNull(),
  startDate: text("start_date").notNull(),
  enrollmentDeadline: text("enrollment_deadline").notNull(),
  status: text("status").notNull().default("pending_material"),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id),
  marketerId: text("marketer_id").references(() => users.id),
  workAccountUserId: text("work_account_user_id").references(() => users.id),
  targetAudiencesJson: text("target_audiences_json").notNull().default("[]"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const courseTermAssignments = sqliteTable("course_term_assignments", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: text("created_at").notNull(),
});

export const courseMaterials = sqliteTable("course_materials", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .unique()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  courseName: text("course_name"),
  coursePrice: text("course_price"),
  courseOutline: text("course_outline"),
  teacherIntro: text("teacher_intro"),
  courseHighlights: text("course_highlights"),
  targetStudents: text("target_students"),
  supplementText: text("supplement_text"),
  supplementFilePath: text("supplement_file_path"),
  confirmed: integer("confirmed", { mode: "boolean" }).notNull().default(false),
  confirmedAt: text("confirmed_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const materialFieldConfidence = sqliteTable("material_field_confidence", {
  id: text("id").primaryKey(),
  courseMaterialId: text("course_material_id")
    .notNull()
    .references(() => courseMaterials.id, { onDelete: "cascade" }),
  fieldName: text("field_name").notNull(),
  extractedValue: text("extracted_value"),
  confidence: text("confidence").notNull(),
});

export const sellingPoints = sqliteTable("selling_points", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  confidence: text("confidence").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  confirmed: integer("confirmed", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});

export const marketingPhases = sqliteTable("marketing_phases", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  phaseType: text("phase_type").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  confirmed: integer("confirmed", { mode: "boolean" }).notNull().default(false),
});

export const calendarTasks = sqliteTable("calendar_tasks", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  taskDate: text("task_date").notNull(),
  taskType: text("task_type").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("pending"),
  createdAt: text("created_at").notNull(),
});

export const materialPlans = sqliteTable("material_plans", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .unique()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  confirmedAt: text("confirmed_at"),
  createdAt: text("created_at").notNull(),
});

export const materialPlanItems = sqliteTable("material_plan_items", {
  id: text("id").primaryKey(),
  planId: text("plan_id")
    .notNull()
    .references(() => materialPlans.id, { onDelete: "cascade" }),
  materialType: text("material_type").notNull(),
  quantity: integer("quantity").notNull().default(1),
  status: text("status").notNull().default("pending"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const generatedContents = sqliteTable("generated_contents", {
  id: text("id").primaryKey(),
  planItemId: text("plan_item_id")
    .notNull()
    .references(() => materialPlanItems.id, { onDelete: "cascade" }),
  step: text("step").notNull(),
  channel: text("channel"),
  contentJson: text("content_json").notNull(),
  promptText: text("prompt_text"),
  selectedSellingPointIds: text("selected_selling_point_ids"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const privateCopySessions = sqliteTable("private_copy_sessions", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  personaId: text("persona_id")
    .notNull()
    .references(() => personas.id),
  posterContentId: text("poster_content_id").references(
    () => generatedContents.id,
  ),
  imagePath: text("image_path"),
  scopeNote: text("scope_note"),
  copyType: text("copy_type").notNull().default("moments"),
  outputsJson: text("outputs_json"),
  createdAt: text("created_at").notNull(),
});

export const riskChecks = sqliteTable("risk_checks", {
  id: text("id").primaryKey(),
  contentId: text("content_id")
    .notNull()
    .references(() => generatedContents.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  violationsJson: text("violations_json").notNull(),
  status: text("status").notNull().default("pending"),
  checkedAt: text("checked_at").notNull(),
});

export const inCourseAssets = sqliteTable("in_course_assets", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  filePath: text("file_path").notNull(),
  assetType: text("asset_type").notNull(),
  caption: text("caption"),
  uploadedById: text("uploaded_by_id")
    .notNull()
    .references(() => users.id),
  createdAt: text("created_at").notNull(),
});

export const publishRecords = sqliteTable("publish_records", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  channel: text("channel").notNull(),
  contentType: text("content_type").notNull(),
  linkedTaskId: text("linked_task_id").references(() => calendarTasks.id),
  contentSummary: text("content_summary"),
  notes: text("notes"),
  publishedAt: text("published_at").notNull(),
  createdAt: text("created_at").notNull(),
});

export const effectRatings = sqliteTable("effect_ratings", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  personaId: text("persona_id").references(() => personas.id),
  materialContentId: text("material_content_id").references(
    () => generatedContents.id,
  ),
  rating: text("rating").notNull(),
  notes: text("notes"),
  ratedById: text("rated_by_id")
    .notNull()
    .references(() => users.id),
  createdAt: text("created_at").notNull(),
});

export const closureReports = sqliteTable("closure_reports", {
  id: text("id").primaryKey(),
  courseTermId: text("course_term_id")
    .notNull()
    .unique()
    .references(() => courseTerms.id, { onDelete: "cascade" }),
  reportJson: text("report_json").notNull(),
  generatedAt: text("generated_at").notNull(),
});

export const knowledgeEntries = sqliteTable("knowledge_entries", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  scenario: text("scenario").notNull(),
  painPoints: text("pain_points").notNull(),
  experience: text("experience").notNull(),
  createdById: text("created_by_id")
    .notNull()
    .references(() => users.id),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const promptTemplates = sqliteTable("prompt_templates", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  materialType: text("material_type"),
  templateText: text("template_text").notNull(),
  createdById: text("created_by_id")
    .notNull()
    .references(() => users.id),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const riskRules = sqliteTable("risk_rules", {
  id: text("id").primaryKey(),
  platform: text("platform").notNull(),
  pattern: text("pattern").notNull(),
  description: text("description").notNull(),
  severity: text("severity").notNull().default("warning"),
});

export const usersRelations = relations(users, ({ many }) => ({
  personas: many(personas),
  ownedTerms: many(courseTerms, { relationName: "owner" }),
}));

export const personasRelations = relations(personas, ({ one }) => ({
  user: one(users, { fields: [personas.userId], references: [users.id] }),
}));

export const courseTermsRelations = relations(courseTerms, ({ one, many }) => ({
  owner: one(users, {
    fields: [courseTerms.ownerId],
    references: [users.id],
    relationName: "owner",
  }),
  marketer: one(users, {
    fields: [courseTerms.marketerId],
    references: [users.id],
    relationName: "marketer",
  }),
  material: one(courseMaterials),
  assignments: many(courseTermAssignments),
}));
