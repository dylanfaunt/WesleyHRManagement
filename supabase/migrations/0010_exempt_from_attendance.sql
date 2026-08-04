-- Generic/shared accounts (e.g. "Wesley Admin") aren't a real individual
-- with a real physical presence expectation — exempt them from no-show
-- detection and late-arrival tracking, without special-casing by name.

alter table employees add column exempt_from_attendance boolean not null default false;
