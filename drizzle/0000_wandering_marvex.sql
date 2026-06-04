CREATE TABLE `calendar_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`task_date` text NOT NULL,
	`task_type` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `closure_reports` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`report_json` text NOT NULL,
	`generated_at` text NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `closure_reports_course_term_id_unique` ON `closure_reports` (`course_term_id`);--> statement-breakpoint
CREATE TABLE `course_materials` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`course_name` text,
	`course_price` text,
	`course_outline` text,
	`teacher_intro` text,
	`course_highlights` text,
	`target_students` text,
	`supplement_text` text,
	`supplement_file_path` text,
	`confirmed` integer DEFAULT false NOT NULL,
	`confirmed_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `course_materials_course_term_id_unique` ON `course_materials` (`course_term_id`);--> statement-breakpoint
CREATE TABLE `course_term_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `course_terms` (
	`id` text PRIMARY KEY NOT NULL,
	`category` text NOT NULL,
	`term_label` text NOT NULL,
	`start_date` text NOT NULL,
	`enrollment_deadline` text NOT NULL,
	`status` text DEFAULT 'pending_material' NOT NULL,
	`owner_id` text NOT NULL,
	`marketer_id` text,
	`work_account_user_id` text,
	`target_audiences_json` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`marketer_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`work_account_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `effect_ratings` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`persona_id` text,
	`material_content_id` text,
	`rating` text NOT NULL,
	`notes` text,
	`rated_by_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`persona_id`) REFERENCES `personas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`material_content_id`) REFERENCES `generated_contents`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`rated_by_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `generated_contents` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_item_id` text NOT NULL,
	`step` text NOT NULL,
	`channel` text,
	`content_json` text NOT NULL,
	`prompt_text` text,
	`selected_selling_point_ids` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`plan_item_id`) REFERENCES `material_plan_items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `in_course_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`file_path` text NOT NULL,
	`asset_type` text NOT NULL,
	`caption` text,
	`uploaded_by_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`uploaded_by_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `knowledge_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`scenario` text NOT NULL,
	`pain_points` text NOT NULL,
	`experience` text NOT NULL,
	`created_by_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `marketing_phases` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`phase_type` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`confirmed` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `material_field_confidence` (
	`id` text PRIMARY KEY NOT NULL,
	`course_material_id` text NOT NULL,
	`field_name` text NOT NULL,
	`extracted_value` text,
	`confidence` text NOT NULL,
	FOREIGN KEY (`course_material_id`) REFERENCES `course_materials`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `material_plan_items` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_id` text NOT NULL,
	`material_type` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`plan_id`) REFERENCES `material_plans`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `material_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`confirmed_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `material_plans_course_term_id_unique` ON `material_plans` (`course_term_id`);--> statement-breakpoint
CREATE TABLE `personas` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`account_type` text NOT NULL,
	`background_json` text NOT NULL,
	`is_active` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `private_copy_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`user_id` text NOT NULL,
	`persona_id` text NOT NULL,
	`poster_content_id` text,
	`image_path` text,
	`scope_note` text,
	`copy_type` text DEFAULT 'moments' NOT NULL,
	`outputs_json` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`persona_id`) REFERENCES `personas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`poster_content_id`) REFERENCES `generated_contents`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `prompt_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`material_type` text,
	`template_text` text NOT NULL,
	`created_by_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `publish_records` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`user_id` text NOT NULL,
	`channel` text NOT NULL,
	`content_type` text NOT NULL,
	`linked_task_id` text,
	`content_summary` text,
	`notes` text,
	`published_at` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`linked_task_id`) REFERENCES `calendar_tasks`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `risk_checks` (
	`id` text PRIMARY KEY NOT NULL,
	`content_id` text NOT NULL,
	`platform` text NOT NULL,
	`violations_json` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`checked_at` text NOT NULL,
	FOREIGN KEY (`content_id`) REFERENCES `generated_contents`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `risk_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`platform` text NOT NULL,
	`pattern` text NOT NULL,
	`description` text NOT NULL,
	`severity` text DEFAULT 'warning' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `selling_points` (
	`id` text PRIMARY KEY NOT NULL,
	`course_term_id` text NOT NULL,
	`content` text NOT NULL,
	`confidence` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`confirmed` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`course_term_id`) REFERENCES `course_terms`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`password_hash` text NOT NULL,
	`role` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);