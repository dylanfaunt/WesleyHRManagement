-- Remove the "pto" time-off type — only personal and sick days exist.
-- Employees start with 4 personal days and 6 sick days.

-- Re-home any existing 'pto' requests as 'personal' before the enum value goes away.
update time_off_requests set type = 'personal' where type = 'pto';

alter type time_off_type rename to time_off_type_old;
create type time_off_type as enum ('personal', 'sick');

alter table time_off_requests
  alter column type type time_off_type using type::text::time_off_type;

drop type time_off_type_old;

alter table employees drop column pto_balance_days;

alter table employees alter column personal_balance_days set default 4;
alter table employees alter column sick_balance_days set default 6;

-- Reset every current employee to the new starting balances (pre-launch test data only).
update employees set personal_balance_days = 4, sick_balance_days = 6;
