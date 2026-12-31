-- Mom's Hand — Production Supabase PostgreSQL Schema & Security Policies
-- Apply this file in the Supabase SQL Editor after creating your project.
-- Enforces strict Row Level Security (RLS), private photo proof storage,
-- duplicate-claim prevention, and role-based admin access (RBAC).

create extension if not exists "pgcrypto";

-- 1. User Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null,
  bio text not null default '',
  home_country text not null default 'Ethiopia',
  role text not null default 'member' check (role in ('member', 'moderator', 'admin')),
  dietary_preferences text[] not null default '{}',
  allergens text[] not null default '{}',
  privacy_passport_public boolean not null default false,
  privacy_recipes_public boolean not null default false,
  mfa_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update safe fields on own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

create policy "Admins can read all profiles"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- 2. Active Devices & Sessions Metadata
create table if not exists public.user_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  device_label text not null,
  ip_prefix text not null default '',
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  last_active_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);

alter table public.user_sessions enable row level security;

create policy "Users manage own sessions"
  on public.user_sessions for all
  using (auth.uid() = user_id);

-- 3. Account Security & Fraud Event Log
create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  email text,
  event_type text not null check (
    event_type in (
      'login_success',
      'login_failed',
      'rate_limited',
      'suspicious_login',
      'password_reset_requested',
      'logout_all',
      'duplicate_photo_blocked',
      'rapid_submission_flagged',
      'account_deleted'
    )
  ),
  severity text not null default 'info' check (severity in ('info', 'warning', 'high')),
  device_label text not null default '',
  ip_prefix text not null default '',
  details text not null default '',
  created_at timestamptz not null default now()
);

alter table public.security_events enable row level security;

create policy "Users read own security events"
  on public.security_events for select
  using (auth.uid() = user_id);

create policy "Admins read all security events"
  on public.security_events for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- 4. Global Countries & Curated Recipes Catalog (target: 195 countries × 5 dishes = 975)
create table if not exists public.countries (
  code char(2) primary key,
  name text not null unique,
  continent text not null check (continent in ('Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania')),
  region text not null default '',
  description text not null default '',
  staples text[] not null default '{}',
  heritage_highlight text
);

alter table public.countries enable row level security;
create policy "Public read countries" on public.countries for select using (true);
create policy "Admin write countries" on public.countries for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create table if not exists public.recipes (
  id text primary key,
  slug text not null unique,
  title text not null,
  native_title text,
  country_code char(2) not null references public.countries(code),
  category text not null check (category in ('Breakfast', 'Lunch', 'Dinner', 'Desserts', 'Drinks')),
  difficulty text not null check (difficulty in ('Beginner', 'Intermediate', 'Traditional Craft')),
  prep_minutes integer not null check (prep_minutes > 0),
  cook_minutes integer not null check (cook_minutes >= 0),
  servings integer not null default 4 check (servings > 0),
  summary text not null,
  cultural_history text not null,
  image_url text,
  ingredients jsonb not null default '[]'::jsonb,
  instructions jsonb not null default '[]'::jsonb,
  dietary_tags text[] not null default '{}',
  allergens text[] not null default '{}',
  food_safety text not null default '',
  source_label text not null default 'Verified Culinary Archive',
  status text not null default 'draft' check (status in ('draft', 'pending', 'published')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.recipes enable row level security;
create policy "Public read published recipes" on public.recipes for select using (status = 'published');
create policy "Admins manage all recipes" on public.recipes for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 5. Passport Food Photo Proof Submissions
create table if not exists public.passport_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  country_code char(2) not null references public.countries(code),
  recipe_id text not null,
  recipe_title text not null,
  storage_path text not null, -- Private Supabase Storage object path (never public URL)
  sha256_hash text not null,
  ai_match_score integer check (ai_match_score between 0 and 100),
  ai_confidence text check (ai_confidence in ('high', 'medium', 'low')),
  ai_observed_food text,
  ai_reasoning text,
  duplicate_detected boolean not null default false,
  fraud_flags text[] not null default '{}',
  status text not null default 'pending_review' check (status in ('pending_review', 'approved', 'rejected')),
  admin_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- Prevent a user from receiving multiple approved stamps for the exact same country
create unique index if not exists idx_unique_approved_country_per_user
  on public.passport_submissions (user_id, country_code)
  where status = 'approved';

create index if not exists idx_submissions_sha256
  on public.passport_submissions (sha256_hash);

alter table public.passport_submissions enable row level security;

create policy "Users insert own photo proofs"
  on public.passport_submissions for insert
  with check (auth.uid() = user_id and status = 'pending_review');

create policy "Users read own photo proofs"
  on public.passport_submissions for select
  using (auth.uid() = user_id);

create policy "Admins review all photo proofs"
  on public.passport_submissions for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 6. World Food Explorer Reward Claims (ONE-TIME 500 ETB reward requires > 100 approved unique countries)
-- Not paid per country and not repeated every 100 countries.
-- NEVER store banking passwords, card numbers, or financial secrets here.
create table if not exists public.reward_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  verified_country_count integer not null check (verified_country_count > 100),
  reward_amount_etb integer not null default 500 check (reward_amount_etb = 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'paid')),
  contact_note text not null default '', -- Non-sensitive preferred contact method only
  payment_reference text, -- Admin manually enters verified external payout receipt ID after genuine transfer
  admin_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_reward_claim_per_user unique (user_id),
  constraint paid_requires_reference check (
    status <> 'paid' or (payment_reference is not null and length(trim(payment_reference)) > 0)
  )
);

-- Prevent modifying or deleting a reward claim once it has been genuinely marked as paid
create or replace function public.lock_paid_reward_claim()
returns trigger language plpgsql as $$
begin
  if old.status = 'paid' then
    raise exception 'Paid reward claims are permanently locked and cannot be altered or claimed again.';
  end if;
  if tg_op = 'UPDATE' and new.status = 'paid' and new.paid_at is null then
    new.paid_at = now();
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

drop trigger if exists trg_lock_paid_reward_claim on public.reward_claims;
create trigger trg_lock_paid_reward_claim
  before update or delete on public.reward_claims
  for each row execute function public.lock_paid_reward_claim();

alter table public.reward_claims enable row level security;

create policy "Users read own reward claim"
  on public.reward_claims for select
  using (auth.uid() = user_id);

create policy "Users insert eligible reward claim once"
  on public.reward_claims for insert
  with check (
    auth.uid() = user_id
    and status = 'pending'
    and verified_country_count > 100
    and reward_amount_etb = 500
    and payment_reference is null
  );

create policy "Admins manage reward claims"
  on public.reward_claims for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 7. Feedback Tickets
create table if not exists public.feedback_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  category text not null,
  subject text not null,
  details text not null,
  delivery_status text not null default 'not_configured',
  status text not null default 'Submitted',
  created_at timestamptz not null default now()
);

alter table public.feedback_tickets enable row level security;
create policy "Admins read feedback" on public.feedback_tickets for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 8. Private Admin Audit Logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_table text not null,
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_logs enable row level security;
create policy "Admins read audit logs" on public.audit_logs for select
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 9. Private Storage Bucket for Food Proof Photos
-- Use signed URLs generated server-side after verifying owner or admin role.
insert into storage.buckets (id, name, public)
values ('food-proof-photos', 'food-proof-photos', false)
on conflict (id) do nothing;

create policy "Users upload to own photo folder"
  on storage.objects for insert
  with check (
    bucket_id = 'food-proof-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users read own photos"
  on storage.objects for select
  using (
    bucket_id = 'food-proof-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
    )
  );
