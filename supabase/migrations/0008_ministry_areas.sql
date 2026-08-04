-- Ministry Areas (admin-editable teams) + Director role.
-- A director's assigned ministry area(s) ARE the area(s) they lead — same
-- join table serves both "which team is this employee on" (any role) and
-- "which team(s) does this director lead" (role = director).

alter type employee_role add value 'director';

create table ministry_areas (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  created_at  timestamptz not null default now()
);

create table employee_ministry_areas (
  employee_id       uuid not null references employees(id) on delete cascade,
  ministry_area_id  uuid not null references ministry_areas(id) on delete cascade,
  primary key (employee_id, ministry_area_id)
);

create index idx_employee_ministry_areas_area on employee_ministry_areas (ministry_area_id);

insert into ministry_areas (name) values
  ('Connect'),
  ('Discipleship'),
  ('Encounter'),
  ('Media'),
  ('Prayer'),
  ('Worship/Production'),
  ('Small Groups'),
  ('Admin'),
  ('Diversity Outreach'),
  ('The Light'),
  ('Missions'),
  ('Social Media'),
  ('Advancement'),
  ('Wesley Store'),
  ('Staff Development');

alter table ministry_areas enable row level security;
alter table employee_ministry_areas enable row level security;
