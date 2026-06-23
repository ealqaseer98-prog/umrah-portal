-- =====================================================================
--  بوابة تسجيل العمرة  —  Umrah Registration Portal  (Phase 1)
--  Supabase / PostgreSQL schema
--  Run this in:  Supabase Dashboard -> SQL Editor -> New query -> Run
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
--  Application-number sequence  (UMR-YYYY-00001)
-- ---------------------------------------------------------------------
create sequence if not exists umr_seq start 1;

-- ---------------------------------------------------------------------
--  CAMPAIGNS  (campaign profiles, created by admin)
-- ---------------------------------------------------------------------
create table if not exists campaigns (
  id              uuid primary key default gen_random_uuid(),
  owner_name      text not null,                 -- اسم صاحب الحملة
  campaign_name   text not null,                 -- اسم الحملة
  license_number  text not null unique,          -- رقم الرخصة
  contact_numbers text not null,                 -- أرقام التواصل
  deputy1_name    text,                          -- اسم النائب الأول
  deputy1_phone   text,                          -- رقم التواصل
  deputy2_name    text,                          -- اسم النائب الثاني
  deputy2_phone   text,                          -- رقم التواصل
  created_by      uuid references auth.users(id),
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  PROFILES  (one per auth user)
-- ---------------------------------------------------------------------
create table if not exists profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  role                text not null default 'campaign' check (role in ('campaign','admin')),
  status              text not null default 'pending' check (status in ('pending','active','rejected')),
  first_name          text,
  last_name           text,
  email               text,
  phone               text,                      -- with country code
  position            text,                      -- منصب
  license_number      text,                      -- رقم الترخيص entered at registration
  campaign_name_input text,                      -- اسم الحملة typed at registration
  campaign_id         uuid references campaigns(id),  -- linked on approval
  reject_reason       text,
  created_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  REQUESTS  (the Umrah / Madinah-visit applications)
-- ---------------------------------------------------------------------
create table if not exists requests (
  id            uuid primary key default gen_random_uuid(),
  app_number    text not null unique
                default ('UMR-' || to_char(now(),'YYYY') || '-' || lpad(nextval('umr_seq')::text, 5, '0')),
  campaign_id   uuid not null references campaigns(id),
  created_by    uuid not null references auth.users(id),
  trip_mode     text not null check (trip_mode in ('road','air')),         -- بر / جو
  destination   text not null check (destination in ('makkah','madinah','both')),
  status        text not null default 'submitted'
                check (status in ('submitted','under_review','returned','approved','rejected')),
  data          jsonb not null default '{}'::jsonb,   -- all dynamic trip fields
  admin_comment text,                                 -- latest send-back comment
  submitted_at  timestamptz not null default now(),
  reviewed_by   uuid references auth.users(id),
  reviewed_at   timestamptz,
  completed_at  timestamptz,                          -- set when approved/rejected
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_requests_campaign on requests(campaign_id);
create index if not exists idx_requests_status   on requests(status);

-- ---------------------------------------------------------------------
--  REQUEST DOCUMENTS  (uploaded files, by field)
-- ---------------------------------------------------------------------
create table if not exists request_documents (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references requests(id) on delete cascade,
  field_key   text not null,        -- which upload field (e.g. housing_contract)
  file_path   text not null,        -- path in storage bucket
  file_name   text not null,
  uploaded_by uuid references auth.users(id),
  uploaded_at timestamptz not null default now()
);
create index if not exists idx_docs_request on request_documents(request_id);

-- ---------------------------------------------------------------------
--  REQUEST ACTIVITY  (history + comments timeline, per application)
-- ---------------------------------------------------------------------
create table if not exists request_activity (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references requests(id) on delete cascade,
  actor_id    uuid references auth.users(id),
  actor_name  text,
  actor_role  text,
  type        text not null check (type in ('status','comment','edit')),
  action      text,                 -- created/submitted/returned/approved/rejected/edited
  comment     text,
  created_at  timestamptz not null default now()
);
create index if not exists idx_activity_request on request_activity(request_id);

-- =====================================================================
--  HELPER FUNCTIONS  (SECURITY DEFINER -> avoid recursive RLS)
-- =====================================================================
create or replace function is_admin()
returns boolean language sql security definer stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function my_campaign_id()
returns uuid language sql security definer stable as $$
  select campaign_id from profiles where id = auth.uid();
$$;

-- =====================================================================
--  NEW-USER TRIGGER  (creates a pending campaign profile on signup)
-- =====================================================================
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into profiles (id, role, status, first_name, last_name, email, phone, position, license_number, campaign_name_input)
  values (
    new.id, 'campaign', 'pending',
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name',
    new.email,
    new.raw_user_meta_data ->> 'phone',
    new.raw_user_meta_data ->> 'position',
    new.raw_user_meta_data ->> 'license_number',
    new.raw_user_meta_data ->> 'campaign_name'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- =====================================================================
--  ROW LEVEL SECURITY
-- =====================================================================
alter table campaigns          enable row level security;
alter table profiles           enable row level security;
alter table requests           enable row level security;
alter table request_documents  enable row level security;
alter table request_activity   enable row level security;

-- profiles ------------------------------------------------------------
drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select using (id = auth.uid() or is_admin());
drop policy if exists profiles_insert on profiles;
create policy profiles_insert on profiles for insert with check (id = auth.uid());
drop policy if exists profiles_update on profiles;
create policy profiles_update on profiles for update using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());

-- campaigns -----------------------------------------------------------
drop policy if exists campaigns_select on campaigns;
create policy campaigns_select on campaigns for select using (is_admin() or id = my_campaign_id());
drop policy if exists campaigns_write on campaigns;
create policy campaigns_write on campaigns for all using (is_admin()) with check (is_admin());

-- requests ------------------------------------------------------------
drop policy if exists requests_select on requests;
create policy requests_select on requests for select using (is_admin() or campaign_id = my_campaign_id());
drop policy if exists requests_insert on requests;
create policy requests_insert on requests for insert with check (campaign_id = my_campaign_id());
drop policy if exists requests_update on requests;
create policy requests_update on requests for update using (is_admin() or campaign_id = my_campaign_id()) with check (is_admin() or campaign_id = my_campaign_id());

-- request_documents ---------------------------------------------------
drop policy if exists docs_select on request_documents;
create policy docs_select on request_documents for select
  using (is_admin() or exists (select 1 from requests r where r.id = request_id and r.campaign_id = my_campaign_id()));
drop policy if exists docs_insert on request_documents;
create policy docs_insert on request_documents for insert
  with check (exists (select 1 from requests r where r.id = request_id and r.campaign_id = my_campaign_id()));

-- request_activity ----------------------------------------------------
drop policy if exists activity_select on request_activity;
create policy activity_select on request_activity for select
  using (is_admin() or exists (select 1 from requests r where r.id = request_id and r.campaign_id = my_campaign_id()));
drop policy if exists activity_insert on request_activity;
create policy activity_insert on request_activity for insert with check (actor_id = auth.uid());

-- =====================================================================
--  STORAGE  (private bucket for uploaded documents)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('umrah-docs', 'umrah-docs', false)
on conflict (id) do nothing;

drop policy if exists umrah_docs_insert on storage.objects;
create policy umrah_docs_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'umrah-docs');

drop policy if exists umrah_docs_select on storage.objects;
create policy umrah_docs_select on storage.objects
  for select to authenticated using (bucket_id = 'umrah-docs');

-- =====================================================================
--  SEED  (run AFTER you create the admin user in Authentication)
--  1) Dashboard -> Authentication -> Add user -> admin@demo.com / a password
--  2) Then run:
--       update profiles set role='admin', status='active'
--       where email = 'admin@demo.com';
--  3) (optional) create a campaign profile to test linking:
--       insert into campaigns (owner_name, campaign_name, license_number, contact_numbers)
--       values ('عبدالله محمد', 'حملة النور', 'LIC-12345', '+973 3000 0000');
-- =====================================================================
