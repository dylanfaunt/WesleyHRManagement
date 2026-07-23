-- Soft-dismiss for no-show flags — keeps the historical record (who no-showed
-- when, and which admin handled it) rather than deleting the row.

alter table no_show_flags
  add column dismissed_at timestamptz,
  add column dismissed_by uuid references employees(id);

create index idx_no_show_flags_unresolved on no_show_flags (date) where dismissed_at is null;
