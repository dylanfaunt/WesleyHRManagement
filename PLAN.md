Church Time Clock PWA — Build Plan
Overview

A Progressive Web App (PWA) for a church to track employee clock in/out, plus additional features like PTO requests. No native App Store deployment — installed via "Add to Home Screen" on iOS.

Two distinct experiences from one codebase:

Kiosk mode — runs on a single iPad in the front office, used only for clock in/out
Staff mode — runs on individual employees' own phones, for everything except clocking in/out (PTO requests, viewing their hours, etc.)
Tech Stack
Frontend: Next.js (React) — pairs natively with Vercel
Hosting: Vercel (free Hobby tier to start)
Database + Auth: Supabase (Postgres + built-in auth, free tier to start)
Push notifications: Web Push API with VAPID keys (free, uses Apple's push infra via Safari)
Version control: GitHub repo, connected to Vercel for auto-deploy on push
Core Data Model (Supabase/Postgres)
employees — id, name, PIN (hashed), role (staff/admin), active status
clock_events — id, employee_id, type (clock_in/clock_out), timestamp, source (kiosk device check)
pto_requests — id, employee_id, start_date, end_date, status (pending/approved/denied), notes
push_subscriptions — id, employee_id, subscription payload (for web push)
Security / Gating Design
Kiosk route (/kiosk) — the only route that renders the clock in/out UI. Requires a long, random secret key passed as a URL query param (e.g. ?key=...) or stored via cookie after first load. Server rejects clock in/out API calls without the correct key. The iPad is set up once with this URL, added to Home Screen — no login flow needed for the kiosk itself.
Employee identification on kiosk: name list or search + short PIN entry per employee, tied to their employees record. This is what creates the actual audit trail (who clocked in, not "admin").
Staff route (/) — normal login (Supabase Auth), shows PTO requests, personal hours history, profile. Does not render a clock-in/out UI at all — not hidden, just absent from this build path.
Optional hardening (v2): IP/network check against the church's public IP as a secondary passive gate on top of the secret key. Self-healing, no device state to lose if the iPad gets reset.
iPad physical setup: install PWA to Home Screen, open Guided Access (Settings → Accessibility → Guided Access), triple-click side button to lock the device to just this app.
MVP Feature List
Kiosk clock in/out screen (employee list/search + PIN pad)
Clock event logging with timestamp
Staff login (own phone) — view personal clock history
PTO request submission (staff) + approve/deny (admin)
Admin dashboard — view all hours, export CSV for payroll
Push notification: reminder if still clocked in past a set time
PWA setup: manifest.json, service worker, install prompt, offline fallback page
Nice-to-Haves (later)
Wrap with Capacitor for real App Store distribution if ever needed
Geofencing/IP check as secondary kiosk gate
Shift scheduling
Multiple kiosk devices (multi-campus)
Deployment Steps
Scaffold Next.js app, push to new GitHub repo
Create Supabase project, set up tables/auth, add env vars to Vercel
Connect GitHub repo to Vercel, deploy
Generate kiosk secret key, set up iPad (Add to Home Screen + Guided Access)
Set up VAPID keys for push, test notification delivery on a real iPhone (16.4+)
Have 2–3 staff test on their own phones before full rollout
Open Questions for Claude Code to Confirm With User
Exact PTO approval workflow (who approves, notification on decision?)
Payroll export format needed (CSV columns, integration with a specific payroll provider?)
Whether admin dashboard needs to be mobile-friendly or desktop-only is fine

MY answers to questions:
1. pto approval workflow should be (non-admin) user requests timeoff, admin users are notified and can approve 
2. Nothing payrool related
3. Definitely need to be mobile friendly

Also let's use typescript for backend

need to be able to request time off, personal days, sick days. Employees should be able to see individual dashboards, admins should be able to see all dashboards