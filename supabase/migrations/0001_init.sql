-- =============================================================================
-- FidVexa — initial schema
-- Self-contained schema. Every business table is keyed to owner_id and isolated
-- via Row Level Security so an owner can only ever see their own data.
--
-- Identity model:
--   owners.id == auth.users.id (the authenticated tradesperson)
--   owner_id everywhere == owners.id
--
-- Trusted server code (Twilio/Stripe webhooks) uses the service-role key, which
-- bypasses RLS. RLS protects all client (anon/authenticated) access.
-- =============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helper: keep updated_at fresh
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ===========================================================================
-- owners — business profile (1:1 with auth.users)
-- ===========================================================================
create table public.owners (
  id                  uuid primary key references auth.users(id) on delete cascade,
  email               text,
  full_name           text,
  business_name       text,
  trade               text,                 -- plumber | electrician | hvac | handyman | other
  business_phone      text,                 -- owner's own public/personal number
  business_email      text,
  website             text,
  address             text,
  google_place_id     text,
  latitude            double precision,
  longitude           double precision,
  timezone            text not null default 'America/New_York',
  ai_mode             text not null default 'approval' check (ai_mode in ('approval','auto')),
  onboarding_completed boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create trigger trg_owners_updated_at
  before update on public.owners
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- work_parameters — scheduling + emergency settings (1:1 with owner)
-- ===========================================================================
create table public.work_parameters (
  owner_id              uuid primary key references public.owners(id) on delete cascade,
  service_radius_miles  numeric not null default 25,
  -- hours: { "mon": {"open":"08:00","close":"17:00"}, ... }  (absent day = closed)
  hours                 jsonb not null default '{
    "mon": {"open":"08:00","close":"17:00"},
    "tue": {"open":"08:00","close":"17:00"},
    "wed": {"open":"08:00","close":"17:00"},
    "thu": {"open":"08:00","close":"17:00"},
    "fri": {"open":"08:00","close":"17:00"}
  }'::jsonb,
  buffer_minutes        integer not null default 30,
  excluded_job_types    text[] not null default '{}',
  emergency_enabled     boolean not null default false,
  emergency_upcharge_cents integer not null default 0,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create trigger trg_work_parameters_updated_at
  before update on public.work_parameters
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- subscriptions — owner Stripe subscription ($39/mo, 14-day trial)
-- ===========================================================================
create table public.subscriptions (
  owner_id               uuid primary key references public.owners(id) on delete cascade,
  stripe_customer_id     text,
  stripe_subscription_id text,
  status                 text not null default 'incomplete',
    -- trialing | active | past_due | canceled | incomplete | unpaid
  price_cents            integer not null default 3900,
  trial_ends_at          timestamptz,
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create trigger trg_subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- twilio_numbers — provisioned FidVexa number per owner
-- ===========================================================================
create table public.twilio_numbers (
  id                     uuid primary key default gen_random_uuid(),
  owner_id               uuid not null references public.owners(id) on delete cascade,
  phone_number           text not null unique,    -- E.164
  twilio_sid             text,
  messaging_service_sid  text,
  status                 text not null default 'active', -- active | released
  forwarding_verified    boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index idx_twilio_numbers_owner on public.twilio_numbers(owner_id);

create trigger trg_twilio_numbers_updated_at
  before update on public.twilio_numbers
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- price_book_items — owner-defined prices (optional; can start empty)
-- ===========================================================================
create table public.price_book_items (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null references public.owners(id) on delete cascade,
  name             text not null,
  description      text,
  price_min_cents  integer,
  price_max_cents  integer,
  active           boolean not null default true,
  source           text not null default 'manual' check (source in ('manual','learned')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index idx_price_book_owner on public.price_book_items(owner_id);

create trigger trg_price_book_updated_at
  before update on public.price_book_items
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- leads — an incoming customer / job opportunity
-- ===========================================================================
create table public.leads (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null references public.owners(id) on delete cascade,
  customer_phone   text not null,            -- E.164
  customer_name    text,
  customer_address text,
  latitude         double precision,
  longitude        double precision,
  status           text not null default 'new'
    check (status in ('new','in_conversation','needs_approval','booked','declined','spam','closed')),
  triage_bucket    text check (triage_bucket in ('menu','estimate','emergency')),
  urgency          text check (urgency in ('normal','urgent','emergency')),
  issue_summary    text,
  source           text not null default 'missed_call' check (source in ('missed_call','sms','manual')),
  last_message_at  timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index idx_leads_owner on public.leads(owner_id);
create index idx_leads_owner_status on public.leads(owner_id, status);

create trigger trg_leads_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- messages — SMS/MMS conversation thread for a lead
-- ===========================================================================
create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.owners(id) on delete cascade,
  lead_id     uuid not null references public.leads(id) on delete cascade,
  direction   text not null check (direction in ('inbound','outbound')),
  sender      text not null default 'customer' check (sender in ('customer','ai','owner','system')),
  body        text,
  twilio_sid  text,
  status      text,                -- queued | sent | delivered | failed | received
  created_at  timestamptz not null default now()
);

create index idx_messages_lead on public.messages(lead_id, created_at);
create index idx_messages_owner on public.messages(owner_id);

-- ===========================================================================
-- media — customer-submitted photos/videos (stored in private bucket)
-- ===========================================================================
create table public.media (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null references public.owners(id) on delete cascade,
  lead_id          uuid references public.leads(id) on delete cascade,
  message_id       uuid references public.messages(id) on delete cascade,
  storage_path     text not null,       -- path within the private bucket
  content_type     text,
  twilio_media_url text,
  created_at       timestamptz not null default now()
);

create index idx_media_lead on public.media(lead_id);
create index idx_media_owner on public.media(owner_id);

-- ===========================================================================
-- jobs — scheduled visits / bookings
-- ===========================================================================
create table public.jobs (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null references public.owners(id) on delete cascade,
  lead_id          uuid references public.leads(id) on delete set null,
  title            text,
  customer_name    text,
  customer_phone   text,
  address          text,
  latitude         double precision,
  longitude        double precision,
  scheduled_start  timestamptz,
  scheduled_end    timestamptz,
  status           text not null default 'scheduled'
    check (status in ('scheduled','en_route','in_progress','completed','canceled')),
  job_type         text check (job_type in ('menu','estimate','emergency')),
  is_emergency     boolean not null default false,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index idx_jobs_owner on public.jobs(owner_id);
create index idx_jobs_owner_start on public.jobs(owner_id, scheduled_start);

create trigger trg_jobs_updated_at
  before update on public.jobs
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- quotes — owner-authored, FidVexa-formatted estimates
-- ===========================================================================
create table public.quotes (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references public.owners(id) on delete cascade,
  lead_id        uuid references public.leads(id) on delete set null,
  job_id         uuid references public.jobs(id) on delete set null,
  customer_name  text,
  customer_phone text,
  status         text not null default 'draft'
    check (status in ('draft','sent','accepted','declined','expired')),
  subtotal_cents integer not null default 0,
  total_cents    integer not null default 0,
  notes          text,
  sent_at        timestamptz,
  responded_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index idx_quotes_owner on public.quotes(owner_id);

create trigger trg_quotes_updated_at
  before update on public.quotes
  for each row execute function public.set_updated_at();

create table public.quote_line_items (
  id               uuid primary key default gen_random_uuid(),
  quote_id         uuid not null references public.quotes(id) on delete cascade,
  owner_id         uuid not null references public.owners(id) on delete cascade,
  description      text not null,
  quantity         numeric not null default 1,
  unit_price_cents integer not null default 0,
  amount_cents     integer not null default 0,
  sort_order       integer not null default 0
);

create index idx_quote_line_items_quote on public.quote_line_items(quote_id);

-- ===========================================================================
-- payments — customer-side priority/emergency fee captures (Stripe)
-- ===========================================================================
create table public.payments (
  id                          uuid primary key default gen_random_uuid(),
  owner_id                    uuid not null references public.owners(id) on delete cascade,
  lead_id                     uuid references public.leads(id) on delete set null,
  job_id                      uuid references public.jobs(id) on delete set null,
  kind                        text not null default 'priority_fee' check (kind in ('priority_fee')),
  amount_cents                integer not null,
  stripe_payment_intent_id    text,
  stripe_checkout_session_id  text,
  status                      text not null default 'pending'
    check (status in ('pending','paid','failed','refunded')),
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);

create index idx_payments_owner on public.payments(owner_id);

create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

-- ===========================================================================
-- push_subscriptions — web push endpoints for the owner PWA
-- ===========================================================================
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.owners(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index idx_push_owner on public.push_subscriptions(owner_id);

-- ===========================================================================
-- notifications — in-app owner alert log
-- ===========================================================================
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.owners(id) on delete cascade,
  type       text not null,
  title      text not null,
  body       text,
  data       jsonb,
  read       boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_notifications_owner on public.notifications(owner_id, read, created_at);

-- ===========================================================================
-- Row Level Security
-- ===========================================================================
alter table public.owners            enable row level security;
alter table public.work_parameters   enable row level security;
alter table public.subscriptions     enable row level security;
alter table public.twilio_numbers    enable row level security;
alter table public.price_book_items  enable row level security;
alter table public.leads             enable row level security;
alter table public.messages          enable row level security;
alter table public.media             enable row level security;
alter table public.jobs              enable row level security;
alter table public.quotes            enable row level security;
alter table public.quote_line_items  enable row level security;
alter table public.payments          enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notifications     enable row level security;

-- owners: a user may only see/modify their own owner row (id == auth.uid())
create policy owners_self_select on public.owners
  for select using (id = auth.uid());
create policy owners_self_insert on public.owners
  for insert with check (id = auth.uid());
create policy owners_self_update on public.owners
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Generic owner_id-scoped policies for every other table.
do $$
declare
  t text;
  owner_scoped text[] := array[
    'work_parameters','subscriptions','twilio_numbers','price_book_items',
    'leads','messages','media','jobs','quotes','quote_line_items',
    'payments','push_subscriptions','notifications'
  ];
begin
  foreach t in array owner_scoped loop
    execute format(
      'create policy %1$s_owner_all on public.%1$I
         for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());',
      t
    );
  end loop;
end$$;
