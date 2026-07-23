-- Defense in depth: enable RLS with zero policies on every table.
-- The app only ever accesses Postgres via the Supabase service_role key
-- (server-only, bypasses RLS by design), so this has no effect on app
-- behavior. It only matters if an anon/authenticated key is ever exposed
-- to client code by mistake — with RLS enabled and no policies, that key
-- can read/write nothing.

alter table employees enable row level security;
alter table clock_events enable row level security;
alter table time_off_requests enable row level security;
alter table push_subscriptions enable row level security;
