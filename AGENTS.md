# AGENTS.md — VISION

- Source of truth: inspect `docs/ARCHITECTURE.md`, `docs/DATABASE-SCHEMA.md`, `docs/DECISIONS.md`, and `docs/PROJECT-STATE.md` before major edits.
- Stack: React + TypeScript + Vite + Tailwind CSS v4 + Supabase (PostgreSQL + RLS) + PWA (no native `.apk`).
- Do not add study timers, weekly study-hour counters, or time-logging analytics.
- Default attendance requirement is 75% per subject (individually overridable).
- Security: never reference a Supabase `service_role` key in frontend code; never read, print, or commit `.env`, `.env.local`, or `.env.*.local`.
- Do not modify files in `docs/` unless explicitly asked.
- Run `npm run build` after code changes to verify zero TypeScript or bundler errors.