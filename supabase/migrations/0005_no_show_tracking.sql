-- Tracks employees who never clocked in on a scheduled work day and had no
-- approved personal/sick request covering it. Persisted (not just computed
-- live) so a flag isn't lost if the employee clocks in very late after the
-- check already ran.

create table no_show_flags (
  id           uuid primary key default gen_random_uuid(),
  employee_id  uuid not null references employees(id) on delete cascade,
  date         date not null,
  created_at   timestamptz not null default now(),
  unique (employee_id, date)
);

create index idx_no_show_flags_date on no_show_flags (date);

alter table no_show_flags enable row level security;
