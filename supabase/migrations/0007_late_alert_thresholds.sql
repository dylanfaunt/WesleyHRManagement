-- Multiple late-arrival alert thresholds (3, 5, 7, 10) instead of a single
-- one-time alert. Tracks the highest threshold already notified for, rather
-- than a boolean, so admins get re-notified as the count climbs further.

alter table employees add column late_alert_threshold_reached int not null default 0;

-- Preserve existing state: anyone already alerted under the old boolean
-- was alerted at the (only) threshold that existed, 3.
update employees set late_alert_threshold_reached = 3 where late_alert_sent = true;

alter table employees drop column late_alert_sent;
