-- Tracks employees who clocked in but never clocked out the same day —
-- mirrors no_show_flags/no_show_count so admins can see it happen and how often.

create table missed_clock_out_flags (
  id           uuid primary key default gen_random_uuid(),
  employee_id  uuid not null references employees(id) on delete cascade,
  date         date not null,
  dismissed_at timestamptz,
  dismissed_by uuid references employees(id),
  created_at   timestamptz not null default now(),
  unique (employee_id, date)
);

create index idx_missed_clock_out_flags_unresolved on missed_clock_out_flags (date) where dismissed_at is null;

alter table employees add column missed_clock_out_count int not null default 0;

alter table missed_clock_out_flags enable row level security;
