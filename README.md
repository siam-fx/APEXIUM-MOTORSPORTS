# APEXIUM MOTORSPORTS v1.0.0 — THE PURSUIT OF THE APEX

Professional sim racing management & performance platform. **Your workspace starts completely empty** — no preloaded tracks, cars, races, championships or results. Everything is created by you.

## Run locally
Open `index.html`, or serve the folder (recommended for PWA): `npx serve .` / VS Code Live Server.

## Deploy on GitHub Pages
Push this folder to a repo → Settings → Pages → Deploy from branch `main` → Save. All paths are relative, so subpath hosting works.

## Install as app (PWA / Android)
Open the deployed site in Chrome → menu → **Install app / Add to Home screen**. Works offline for the app shell; cloud sync needs internet and says so honestly.

## Cloud sync setup (Supabase) — you must do this part
Sync is real, never faked. Until configured, the app runs in clearly-labelled **Local mode** (browser storage only).

1. Create a free project at https://supabase.com
2. SQL Editor → paste and run `supabase/schema.sql` (creates tables + Row Level Security).
3. Project Settings → API: copy the **Project URL** and **anon/publishable key**. Never use the `service_role` key in the app.
4. In APEXIUM → Settings → Cloud Sync: paste URL + key → Save Config.
5. Register with email/password (confirm via email if asked), then Login.
6. **Sync Push** uploads your workspace; on another device login and **Sync Pull**. Repeat push/pull to move changes between PC and phone.
7. Optional: Authentication → URL Configuration → add your GitHub Pages URL for password-reset emails.

Security: RLS means each account can only read/write its own rows. The anon key is safe in the frontend only because RLS is enabled.

## Everyday use
Add tracks/cars first (Tracks & Mastery / Garage), then races (link track, car, championship), mark races completed with results, add lap times for Performance Lab analysis. Championships calculate points from linked races using each championship's own points table.

## Backup & restore
Settings → Export JSON (full backup), Export Races CSV, Import JSON (validated, confirms before replacing). Export regularly, especially in Local mode.

## Honest limitations
- Cloud sync is push/pull of your workspace (not realtime multi-device live editing); last push wins — pull before editing on a second device.
- No live telemetry or automatic game integration; lap times/results are manual or imported by you.
- Image upload fields are not included in this build; car/track images can be added later via Supabase Storage.
- Normalized SQL tables are provided; the app syncs via the RLS-protected `apexium_workspaces` table for reliability.
