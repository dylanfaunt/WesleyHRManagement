-- Lead Directors have the exact same permission set as a director, plus the
-- ability to approve/deny late-arrival requests org-wide (not just from
-- employees on their own ministry area(s)). Only meaningful on directors,
-- but not constrained to that role at the DB level — kept simple, same as
-- exempt_from_attendance.

alter table employees add column is_lead_director boolean not null default false;
