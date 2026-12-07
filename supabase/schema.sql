-- Soko Nest — Supabase Postgres Schema
-- Run this entire script once in Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.nests (
  id text primary key,
  name text not null,
  location text not null,
  capacity integer not null default 20,
  active_caregivers integer not null default 2,
  sponsored_capex_kes integer not null default 0
);

create table if not exists public.parents (
  id text primary key,
  name text not null,
  phone text not null,
  secret_word text not null,
  national_id_last4 text not null,
  occupation text not null default 'Market Trader'
);

create table if not exists public.children (
  id text primary key,
  name text not null,
  age integer not null,
  level text not null check (level in ('Seed', 'Sprout', 'Bloom')),
  parent_id text not null references public.parents(id) on delete cascade,
  consecutive_mastered_count integer not null default 0
);

create table if not exists public.bookings (
  id text primary key,
  child_id text not null references public.children(id) on delete cascade,
  parent_id text not null references public.parents(id) on delete cascade,
  date text not null,
  fee_kes integer not null default 100,
  plan text default 'daily',
  payment_status text not null check (payment_status in ('pending', 'paid')),
  pickup_otp text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id text primary key,
  booking_id text not null references public.bookings(id) on delete cascade,
  nest_id text not null references public.nests(id) on delete cascade,
  child_id text not null references public.children(id) on delete cascade,
  date text not null,
  otp_code text not null,
  check_in_time text,
  check_out_time text,
  override_used boolean not null default false,
  override_reason text,
  early_medical_pickup boolean not null default false,
  verified boolean not null default false,
  routine jsonb not null default '{"arrival":false,"porridge":false,"play":false,"rest":false,"pickup":false}'::jsonb,
  security_log jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id text primary key,
  child_id text not null references public.children(id) on delete cascade,
  session_id text not null,
  date text not null,
  skill_area text not null check (skill_area in ('Counting', 'Letter Sounds', 'Oral Language')),
  status text not null check (status in ('Emerging', 'Developing', 'Mastered')),
  sms_text_sw text not null,
  level_up_suggested boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id text primary key,
  booking_id text not null references public.bookings(id) on delete cascade,
  nest_id text not null references public.nests(id) on delete cascade,
  amount_kes integer not null,
  method text not null default 'M-Pesa Buy Goods Till - KES 0 fee',
  status text not null default 'simulated_paid',
  mpesa_ref text not null,
  timestamp timestamptz not null default now()
);

create table if not exists public.sms_inbox (
  id text primary key,
  parent_id text not null references public.parents(id) on delete cascade,
  sender_label text not null,
  kind text not null check (kind in ('INFO', 'OTP', 'SECURITY_ALERT', 'PROGRESS_SMS')),
  text text not null,
  otp_highlight text,
  mpesa_ref text,
  report_id text,
  timestamp timestamptz not null default now()
);

create table if not exists public.sponsor_pledges (
  id text primary key,
  nest_id text not null references public.nests(id) on delete cascade,
  sponsor_name text not null,
  amount_kes integer not null,
  timestamp timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Indexes for fast USSD lookups and daily roster queries
create index if not exists idx_bookings_date_child on public.bookings(date, child_id);
create index if not exists idx_sessions_date_child on public.sessions(date, child_id);
create index if not exists idx_sms_parent_time on public.sms_inbox(parent_id, timestamp desc);
create index if not exists idx_parents_phone on public.parents(phone);

-- Disable RLS for server-side API route / hackathon prototype access
-- (All reads/writes go through Next.js API routes using SUPABASE_SERVICE_ROLE_KEY)
alter table public.nests disable row level security;
alter table public.parents disable row level security;
alter table public.children disable row level security;
alter table public.bookings disable row level security;
alter table public.sessions disable row level security;
alter table public.reports disable row level security;
alter table public.payments disable row level security;
alter table public.sms_inbox disable row level security;
alter table public.sponsor_pledges disable row level security;
alter table public.app_settings disable row level security;
