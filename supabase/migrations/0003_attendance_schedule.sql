-- Weekly work schedule + holiday/break calendar, used to detect late clock-ins.

create table work_schedule_days (
  day_of_week       smallint primary key,   -- Luxon weekday: 1=Monday ... 7=Sunday
  is_work_day       boolean not null default false,
  late_threshold_time time,                 -- null when is_work_day is false
  constraint chk_day_of_week check (day_of_week between 1 and 7)
);

insert into work_schedule_days (day_of_week, is_work_day, late_threshold_time) values
  (1, true,  '09:05:00'),  -- Monday
  (2, true,  '07:35:00'),  -- Tuesday
  (3, true,  '09:05:00'),  -- Wednesday
  (4, true,  '09:05:00'),  -- Thursday
  (5, false, null),        -- Friday
  (6, false, null),        -- Saturday
  (7, false, null);        -- Sunday

create table calendar_exceptions (
  id          uuid primary key default gen_random_uuid(),
  label       text not null,
  start_date  date not null,
  end_date    date not null,
  created_at  timestamptz not null default now(),
  constraint chk_calendar_range check (end_date >= start_date)
);

create index idx_calendar_exceptions_range on calendar_exceptions (start_date, end_date);

alter table employees
  add column late_clock_in_count int not null default 0,
  add column late_alert_sent boolean not null default false;

alter table work_schedule_days enable row level security;
alter table calendar_exceptions enable row level security;
