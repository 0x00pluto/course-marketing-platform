-- baseline schema for Supabase PostgreSQL
-- Mirrors src/db/schema for future migration

create extension if not exists "uuid-ossp";

create table if not exists users (
  id text primary key,
  email text not null unique,
  name text not null,
  password_hash text not null,
  role text not null,
  created_at timestamptz not null default now()
);

create table if not exists personas (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  name text not null,
  account_type text not null,
  background_json text not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists course_terms (
  id text primary key,
  category text not null,
  term_label text not null,
  start_date text not null,
  enrollment_deadline text not null,
  status text not null default 'pending_material',
  owner_id text not null references users(id),
  marketer_id text references users(id),
  work_account_user_id text references users(id),
  target_audiences_json text not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists course_term_assignments (
  id text primary key,
  course_term_id text not null references course_terms(id) on delete cascade,
  user_id text not null references users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists course_materials (
  id text primary key,
  course_term_id text not null unique references course_terms(id) on delete cascade,
  course_name text,
  course_price text,
  course_outline text,
  teacher_intro text,
  course_highlights text,
  target_students text,
  supplement_text text,
  supplement_file_path text,
  confirmed boolean not null default false,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists material_field_confidence (
  id text primary key,
  course_material_id text not null references course_materials(id) on delete cascade,
  field_name text not null,
  extracted_value text,
  confidence text not null
);

create table if not exists selling_points (
  id text primary key,
  course_term_id text not null references course_terms(id) on delete cascade,
  content text not null,
  confidence text not null,
  sort_order integer not null default 0,
  confirmed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists marketing_phases (
  id text primary key,
  course_term_id text not null references course_terms(id) on delete cascade,
  phase_type text not null,
  start_date text not null,
  end_date text not null,
  confirmed boolean not null default false
);

create table if not exists calendar_tasks (
  id text primary key,
  course_term_id text not null references course_terms(id) on delete cascade,
  task_date text not null,
  task_type text not null,
  title text not null,
  description text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists material_plans (
  id text primary key,
  course_term_id text not null unique references course_terms(id) on delete cascade,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists material_plan_items (
  id text primary key,
  plan_id text not null references material_plans(id) on delete cascade,
  material_type text not null,
  quantity integer not null default 1,
  status text not null default 'pending',
  sort_order integer not null default 0
);

create table if not exists generated_contents (
  id text primary key,
  plan_item_id text not null references material_plan_items(id) on delete cascade,
  step text not null,
  channel text,
  content_json text not null,
  prompt_text text,
  selected_selling_point_ids text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private_copy_sessions (
  id text primary key,
  course_term_id text not null references course_terms(id) on delete cascade,
  user_id text not null references users(id),
  persona_id text not null references personas(id),
  poster_content_id text references generated_contents(id),
  image_path text,
  scope_note text,
  copy_type text not null default 'moments',
  outputs_json text,
  created_at timestamptz not null default now()
);

create table if not exists risk_checks (
  id text primary key,
  content_id text not null references generated_contents(id) on delete cascade,
  platform text not null,
  violations_json text not null,
  status text not null default 'pending',
  checked_at timestamptz not null default now()
);

create table if not exists in_course_assets (
  id text primary key,
  course_term_id text not null references course_terms(id) on delete cascade,
  file_path text not null,
  asset_type text not null,
  caption text,
  uploaded_by_id text not null references users(id),
  created_at timestamptz not null default now()
);

create table if not exists publish_records (
  id text primary key,
  course_term_id text not null references course_terms(id) on delete cascade,
  user_id text not null references users(id),
  channel text not null,
  content_type text not null,
  linked_task_id text references calendar_tasks(id),
  content_summary text,
  notes text,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists effect_ratings (
  id text primary key,
  course_term_id text not null references course_terms(id) on delete cascade,
  persona_id text references personas(id),
  material_content_id text references generated_contents(id),
  rating text not null,
  notes text,
  rated_by_id text not null references users(id),
  created_at timestamptz not null default now()
);

create table if not exists closure_reports (
  id text primary key,
  course_term_id text not null unique references course_terms(id) on delete cascade,
  report_json text not null,
  generated_at timestamptz not null default now()
);

create table if not exists knowledge_entries (
  id text primary key,
  title text not null,
  scenario text not null,
  pain_points text not null,
  experience text not null,
  created_by_id text not null references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists prompt_templates (
  id text primary key,
  name text not null,
  category text not null,
  material_type text,
  template_text text not null,
  created_by_id text not null references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists risk_rules (
  id text primary key,
  platform text not null,
  pattern text not null,
  description text not null,
  severity text not null default 'warning'
);

-- RLS placeholders (enable when migrating to Supabase Auth)
alter table users enable row level security;
alter table course_terms enable row level security;

create policy if not exists course_terms_select_authenticated
  on course_terms for select
  to authenticated
  using (true);
