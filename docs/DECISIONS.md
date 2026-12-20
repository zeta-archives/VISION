# VISION — Architectural & Product Decisions Log

| Date | Decision | Reasoning |
| :--- | :--- | :--- |
| 2026-12-20 | **5-Account Limit: Open to first 5 users** | Enforced atomically at the PostgreSQL level via a `BEFORE INSERT` trigger with a transaction advisory lock; no invite code required. |
| 2026-12-20 | **Default Attendance Target: 75%** | Applied globally by default to new subjects, with per-subject overrides supported in the `subjects` table. |
| 2026-12-20 | **Exclude Study Timer & Study-Hour Analytics** | Removed from sidebar, Home metric strip, Academics, and Analytics to keep VISION focused strictly on academic management. |
| 2026-12-20 | **Decouple `timetable_entries` from `lectures`** | Prevents mid-semester timetable edits or holidays from corrupting historical attendance records. |
| 2026-12-20 | **Supabase + RLS over custom backend** | Provides built-in Auth, PostgreSQL, and database-enforced multi-user isolation without extra backend maintenance. |
| 2026-12-20 | **Mobile Delivery: PWA only (no native `.apk`)** | Deployed as a Progressive Web App (`vite-plugin-pwa` with manifest, icons, and service worker) for one-tap install on Android/iOS and automatic updates over the next 3 years without native SDK maintenance. |
| 2026-12-20 | **Coding Agents: Antigravity + Kilo Code (replacing Kiro)** | Kiro failed to load models, so Antigravity handles larger multi-file phases and Kilo Code handles setup, core logic/tests, bug fixes, and docs. |