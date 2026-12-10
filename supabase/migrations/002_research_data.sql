-- Human, Perhaps · 人乎？ — migration 002: research data collection
--
-- Non-destructive: only creates what is missing and adds one nullable
-- column. Existing tables and rows (dealt_questions, typed_questions) are
-- left exactly as they are. Safe to run more than once.
--
-- Access model
--   • Every table here has Row Level Security on and NO policies, and the
--     anon / authenticated roles have no privileges on them. Visitors'
--     browsers therefore cannot read or write any of it directly.
--   • The website's server functions (Vercel, /api/*) use the secret key
--     (service role), check and validate every request, then write.
--   • The `recordings` bucket is private. Browsers upload only through
--     one-time signed upload URLs issued by the server; nobody can list or
--     download recordings except the researcher (dashboard or /admin).

-- ---------------------------------------------------------------------------
-- Participants: one pseudonymous ID per visit, created when consent is given.
-- No names, emails or other identifying details are stored.
-- ---------------------------------------------------------------------------
create table if not exists public.participants (
  id               uuid primary key,                 -- random, made in the browser
  created_at       timestamptz not null default now(),
  participant_group text check (participant_group in ('3-7', '8-13', '14+')),
  interface_lang   text check (interface_lang in ('en', 'zh')),
  consent_given    boolean not null check (consent_given),
  consent_version  text not null check (char_length(consent_version) <= 40),
  consented_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Every uploaded recording, and what the machine heard in it.
-- The machine transcription is written here by the server only, so the
-- original can never be overwritten by what the participant corrects.
-- ---------------------------------------------------------------------------
create table if not exists public.audio_files (
  path                 text primary key,             -- {participant_id}/{record_id}.{ext} in bucket "recordings"
  participant_id       uuid not null references public.participants (id) on delete cascade,
  record_kind          text not null check (record_kind in ('response', 'participant_question')),
  record_id            uuid not null,                -- responses.id or participant_questions.id
  mime_type            text not null,
  size_bytes           integer check (size_bytes > 0),
  duration_seconds     numeric(8, 2) check (duration_seconds >= 0),
  uploaded             boolean not null default false,
  transcription_status text not null default 'pending'
                       check (transcription_status in ('pending', 'processing', 'completed', 'failed', 'not_configured')),
  transcript_text      text,
  transcript_language  text,
  transcription_provider text,
  transcription_model  text,
  transcription_error  text,
  transcription_attempts integer not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (record_kind, record_id)
);
create index if not exists audio_files_participant_idx on public.audio_files (participant_id);

-- ---------------------------------------------------------------------------
-- Answers to the installation's questions (voice or written).
-- `id` is made in the browser when the answer is started, so a repeated
-- submit of the same answer hits the primary key instead of duplicating it.
-- ---------------------------------------------------------------------------
create table if not exists public.responses (
  id                    uuid primary key,
  participant_id        uuid not null references public.participants (id) on delete cascade,
  participant_group     text not null check (participant_group in ('3-7', '8-13', '14+')),
  question_id           text not null check (question_id ~ '^q[0-9]{2}$'),
  question_text         text not null,               -- exactly as shown, in question_lang
  question_lang         text not null check (question_lang in ('en', 'zh')),
  response_method       text not null check (response_method in ('voice', 'text')),
  response_lang         text check (response_lang in ('en', 'zh', 'mixed', 'unknown')),
  audio_path            text unique references public.audio_files (path) on delete set null,
  audio_mime_type       text,
  duration_seconds      numeric(8, 2) check (duration_seconds >= 0),
  transcript_original   text,                        -- machine output, never edited
  transcript_corrected  text,                        -- the participant's corrected version
  written_response      text check (char_length(written_response) <= 20000),
  transcription_status  text not null
                        check (transcription_status in ('not_applicable', 'pending', 'processing', 'completed', 'failed', 'not_configured')),
  consent_given         boolean not null check (consent_given),
  consent_version       text not null,
  submitted_at          timestamptz not null default now(),
  check (
    (response_method = 'voice' and written_response is null)
    or (response_method = 'text' and audio_path is null and written_response is not null)
  )
);
create index if not exists responses_participant_idx on public.responses (participant_id);
create index if not exists responses_question_idx on public.responses (question_id);

-- ---------------------------------------------------------------------------
-- Questions the participants ask themselves. Stored apart from answers.
-- No AI answers are generated for them.
-- ---------------------------------------------------------------------------
create table if not exists public.participant_questions (
  id                    uuid primary key,
  participant_id        uuid not null references public.participants (id) on delete cascade,
  participant_group     text check (participant_group in ('3-7', '8-13', '14+')),
  interface_lang        text not null check (interface_lang in ('en', 'zh')),
  submission_method     text not null check (submission_method in ('voice', 'text')),
  question_lang         text check (question_lang in ('en', 'zh', 'mixed', 'unknown')),
  audio_path            text unique references public.audio_files (path) on delete set null,
  audio_mime_type       text,
  duration_seconds      numeric(8, 2) check (duration_seconds >= 0),
  transcript_original   text,
  transcript_corrected  text,
  written_question      text check (char_length(written_question) <= 5000),
  transcription_status  text not null
                        check (transcription_status in ('not_applicable', 'pending', 'processing', 'completed', 'failed', 'not_configured')),
  consent_given         boolean not null check (consent_given),
  consent_version       text not null,
  submitted_at          timestamptz not null default now(),
  check (
    (submission_method = 'voice' and written_question is null)
    or (submission_method = 'text' and audio_path is null and written_question is not null)
  )
);
create index if not exists participant_questions_participant_idx on public.participant_questions (participant_id);

-- ---------------------------------------------------------------------------
-- The existing visit log gains an optional participant ID (nullable, so the
-- rows already there stay valid). From now on the site logs dealt questions
-- only after consent, with the participant's ID.
-- ---------------------------------------------------------------------------
alter table public.dealt_questions add column if not exists participant_id uuid;
create index if not exists dealt_questions_participant_idx on public.dealt_questions (participant_id);

-- ---------------------------------------------------------------------------
-- Rate limiting for the server functions (no extra service needed).
-- ---------------------------------------------------------------------------
create table if not exists public.rate_events (
  id         bigint generated always as identity primary key,
  bucket     text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_events_bucket_idx on public.rate_events (bucket, created_at);

create or replace function public.hit_rate_limit(p_bucket text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  recent integer;
begin
  -- now and then, forget events older than a day
  if random() < 0.02 then
    delete from public.rate_events where created_at < now() - interval '1 day';
  end if;
  select count(*) into recent
    from public.rate_events
   where bucket = p_bucket
     and created_at > now() - make_interval(secs => p_window_seconds);
  if recent >= p_max then
    return false;
  end if;
  insert into public.rate_events (bucket) values (p_bucket);
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lock everything down: RLS on, no policies, no privileges for visitors.
-- ---------------------------------------------------------------------------
alter table public.participants          enable row level security;
alter table public.audio_files           enable row level security;
alter table public.responses             enable row level security;
alter table public.participant_questions enable row level security;
alter table public.rate_events           enable row level security;

revoke all on public.participants, public.audio_files, public.responses,
              public.participant_questions, public.rate_events
  from anon, authenticated;
revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- Private bucket for the original recordings (25 MB per file, audio only).
-- No storage policies are added, so only the server and the dashboard can
-- reach these files.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'recordings', 'recordings', false, 26214400,
  array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/mpeg', 'audio/wav', 'audio/x-wav']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
