-- Church Time Clock PWA — initial schema

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

create type employee_role as enum ('employee', 'admin');
create type clock_event_type as enum ('clock_in', 'clock_out');
create type time_off_type as enum ('pto', 'personal', 'sick');
create type request_status as enum ('pending', 'approved', 'denied');

create table employees (
  id                    uuid primary key default gen_random_uuid(),
  full_name             text not null,
  pin_hash              text,                        -- null until employee completes first-login PIN setup
  role                  employee_role not null default 'employee',
  active                boolean not null default true,
  pto_balance_days      numeric(6,2) not null default 0,
  personal_balance_days numeric(6,2) not null default 0,
  sick_balance_days     numeric(6,2) not null default 0,
  failed_pin_attempts   int not null default 0,
  pin_locked_until      timestamptz,
  last_reminder_sent_at timestamptz,   -- cleared on new clock_in, set when "still clocked in" push fires
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index idx_employees_name_trgm on employees using gin (full_name gin_trgm_ops);
create index idx_employees_active on employees (active) where active = true;

create table clock_events (
  id            uuid primary key default gen_random_uuid(),
  employee_id   uuid not null references employees(id) on delete restrict,
  event_type    clock_event_type not null,
  occurred_at   timestamptz not null default now(),
  source        text not null default 'kiosk',
  corrected_by  uuid references employees(id),   -- set if an admin manually inserted/edited this event
  created_at    timestamptz not null default now()
);

create index idx_clock_events_employee_time on clock_events (employee_id, occurred_at);

create table time_off_requests (
  id           uuid primary key default gen_random_uuid(),
  employee_id  uuid not null references employees(id) on delete restrict,
  type         time_off_type not null,
  start_date   date not null,
  end_date     date not null,
  notes        text,
  status       request_status not null default 'pending',
  decided_by   uuid references employees(id),
  decided_at   timestamptz,
  created_at   timestamptz not null default now(),
  constraint chk_date_range check (end_date >= start_date)
);

create index idx_time_off_employee on time_off_requests (employee_id, created_at desc);
create index idx_time_off_status on time_off_requests (status) where status = 'pending';

create table push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  employee_id  uuid not null references employees(id) on delete cascade,
  endpoint     text not null unique,
  p256dh       text not null,
  auth         text not null,
  created_at   timestamptz not null default now()
);

create index idx_push_subscriptions_employee on push_subscriptions (employee_id);

-- keep updated_at current on employees
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_employees_updated_at
  before update on employees
  for each row
  execute function set_updated_at();
