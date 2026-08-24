-- Late-arrival requests: unlimited (no balance/budget), unlike personal and
-- sick days. Approving one exempts that day's clock-in from the automatic
-- late-arrival ding (checked at clock-in time, so only a request approved
-- before the employee clocks in actually skips the ding — see
-- lib/attendance/lateTracking.ts). The explanation reuses the existing
-- notes column (made mandatory in the API for this type); arrival_time
-- holds the reported time of arrival.

alter type time_off_type add value 'late_arrival';

alter table time_off_requests add column arrival_time time;
