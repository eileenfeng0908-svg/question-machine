-- Human, Perhaps · 人乎？ — migration 001: visit log (already applied)
--
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again: it only creates what is missing.
--
-- Visitors (the "anon" role, i.e. the website with its publishable key) can
-- only ADD rows. They cannot read, change or delete anything; you see all
-- rows in the dashboard (Table Editor), which bypasses these rules.

-- One row each time a marked key deals a question.
create table if not exists public.dealt_questions (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  session_id  uuid not null,                       -- one browser tab's visit
  question_id text not null check (question_id ~ '^q[0-9]{2}$'),
  age_group   text not null check (age_group in ('3-7', '8-13', '14+')),
  key         text check (char_length(key) <= 12), -- which typewriter key was pressed
  lang        text not null check (lang in ('en', 'zh'))
);

-- One row each time a visitor finishes "type your own question".
create table if not exists public.typed_questions (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  session_id  uuid not null,
  body        text not null check (char_length(btrim(body)) between 1 and 600),
  age_group   text check (age_group in ('3-7', '8-13', '14+')), -- empty if no age was chosen
  lang        text not null check (lang in ('en', 'zh'))
);

alter table public.dealt_questions enable row level security;
alter table public.typed_questions enable row level security;

-- Insert-only for the website. No select / update / delete policies exist,
-- so those are refused for visitors.
drop policy if exists "website can add dealt questions" on public.dealt_questions;
create policy "website can add dealt questions"
  on public.dealt_questions for insert to anon with check (true);

drop policy if exists "website can add typed questions" on public.typed_questions;
create policy "website can add typed questions"
  on public.typed_questions for insert to anon with check (true);

revoke all on public.dealt_questions, public.typed_questions from anon;
grant insert on public.dealt_questions, public.typed_questions to anon;
