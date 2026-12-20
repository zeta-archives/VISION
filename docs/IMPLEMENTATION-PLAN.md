# VISION — Phased Implementation Plan

> Track progress by marking `[x]` only after a phase passes its completion criteria and is committed to GitHub.

- [x] **Phase 0 — Project Planning & Documentation**
  - Goal: Finalize `architecture.md`, `database-schema.md`, `implementation-plan.md`, `project-state.md`, `decisions.md`, and initialize GitHub repo.
- [ ] **Phase 1 — Project Setup & Development Environment**
  - Goal: Initialize React + TypeScript + Vite + Tailwind CSS v4, folder structure, React Router, `.env.example`, and Supabase client connection.
  - Done when: App runs locally with zero errors and connects to Supabase.
- [ ] **Phase 2 — Design System & Frontend Shell**
  - Goal: Implement CSS tokens (`#0E1116` canvas, ambient glows, glassmorphism cards, Red Hat Text / Radio Canada Big / Fira Code), 240px sidebar, responsive shell, auth screens, and page skeletons (no study timers).
  - Done when: All 7 protected pages + auth views render with consistent glass styling across desktop/mobile.
- [ ] **Phase 3 — Supabase Database, Authentication & Security**
  - Goal: Run SQL migrations for all tables, enable RLS on every table, implement atomic 5-account registration cap, and wire Auth (signup, login, logout, password reset, account deletion, protected routes).
  - Done when: 5 isolated accounts work, cross-user access fails, and a 6th signup is rejected at the database level.
- [ ] **Phase 4 — Semester & Subject Management**
  - Goal: Full CRUD for semesters (active semester selection, dates) and subjects (code, credits, color, per-subject attendance target defaulting to 75%) + post-signup onboarding.
  - Done when: Users can create/edit semesters and subjects with full persistence across sessions.
- [ ] **Phase 5 — Timetable, Holidays & Lecture Generation Engine**
  - Goal: Weekly Mon–Fri timetable builder, holiday/non-teaching day manager, and lecture generator that preserves historical attendance when future timetables change.
  - Done when: Planned lectures generate accurately, exclude weekends/holidays, and respect historical records.
- [ ] **Phase 6 — Core Attendance Engine**
  - Goal: Per-lecture marking (Present, Absent, Cancelled, Pending), extra lectures, class/day cancellations, safe-bunk calculator, recovery calculator, semester-end projection, alerts, and unit tests.
  - Done when: All calculation edge cases (0 lectures, <75%, extra classes, cancellations, mid-sem timetable edits) pass tests.
- [ ] **Phase 7 — Home Dashboard & Attendance Interface**
  - Goal: Connect real user data to the 2-column Home dashboard (4 metric cards, today's timetable with quick marking, subjects at risk, deadlines, revisions) and full Attendance page.
  - Done when: Marking attendance updates all dashboard and subject metrics immediately.
- [ ] **Phase 8 — Syllabus & Academic Progress**
  - Goal: Subject units/topics CRUD, status tracking, revision scheduling, and assessment/marks tracker.
  - Done when: Syllabus completion percentages, revisions, and marks calculate and persist cleanly.
- [ ] **Phase 9 — Assignments, Tasks & Calendar**
  - Goal: Assignments CRUD, general tasks with filters, and unified Calendar (Month, Week, Agenda) displaying lectures, deadlines, exams, revisions, holidays, and custom events.
  - Done when: All modules stay synchronized in the calendar and support click-to-inspect.
- [ ] **Phase 10 — Analytics & Reports**
  - Goal: Attendance trends/heatmap, academic progress charts, weekly summary, and PDF semester report export (no study-hour analytics).
  - Done when: All analytics match core module figures with zero discrepancies.
- [ ] **Phase 11 — Final QA, Security Audit & Deployment**
  - Goal: End-to-end testing (auth, RLS, 5-user cap, attendance math, responsiveness), production Supabase setup, and Vercel deployment.
  - Done when: Live production app is verified for up to 5 independent users.
  - Add PWA setup (`vite-plugin-pwa`, web app manifest, app icons, and service worker) and test Android Chrome installation + offline shell loading before final release.