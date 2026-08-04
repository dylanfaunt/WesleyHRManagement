-- Running no-show count per employee, mirroring late_clock_in_count — shown
-- on the employee profile, individually editable, mass-resettable.

alter table employees add column no_show_count int not null default 0;
