-- Plaintext PIN for fast kiosk lookups. The kiosk previously identified an
-- employee by bcrypt-comparing a typed PIN against every active employee's
-- pin_hash in sequence — correct, but too slow for a walk-up kiosk. This
-- column lets the kiosk look an employee up directly (and is cached in
-- Redis in front of that). pin_hash stays authoritative for dashboard
-- login, which isn't on the hot path this fixes.
--
-- Deliberate tradeoff: kiosk PINs are no longer protected by hashing — a DB
-- leak now exposes them directly. Accepted because this is a low-stakes
-- walk-up kiosk, PINs are only 4 digits, and the kiosk endpoints already
-- have no rate-limiting (bcrypt's slowness was the only thing standing
-- between a kiosk and brute-force guessing anyway).
alter table employees add column pin text;

-- Mirrors the uniqueness that application code already enforces among
-- active employees (see isPinTaken) as a backstop.
create unique index employees_pin_active_unique
  on employees (pin)
  where active and pin is not null;
