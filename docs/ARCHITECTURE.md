# VISION — Technical Architecture

## 1. Technology Stack
- **Frontend:** React + TypeScript
- **Build Tool:** Vite (requires Node.js 20.19+ or 22.12+)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite` plugin, `@import "tailwindcss";`) + centralized CSS variables (`src/styles/tokens.css`)
- **Routing:** React Router v6/v7 (with `<ProtectedRoute>` wrapper for authenticated routes)
- **Backend & Database:** Supabase (PostgreSQL + Supabase Auth + Row Level Security)
- **Icons:** Material Symbols Outlined
- **Fonts:** Red Hat Text (display), Radio Canada Big (body), Fira Code (tabular data/metrics)
- **Source Control & Hosting:** GitHub + Vercel

## 2. Folder Structure
VISION/
├── docs/                  # Single source of truth (features, designs, architecture, schema, state)
├── public/
├── supabase/
│   └── migrations/        # Versioned SQL migrations (tables, RLS, triggers)
├── src/
│   ├── components/
│   │   ├── ui/            # Reusable glass primitives (GlassCard, Button, Badge, Modal, ProgressBar)
│   │   └── layout/        # AppShell, Sidebar, PageHeader, AmbientGlows
│   ├── contexts/          # AuthContext, SemesterContext, ThemeContext
│   ├── hooks/             # Custom React hooks (useAttendance, useTimetable, etc.)
│   ├── lib/               # Supabase client initialization, constants
│   ├── pages/             # Home, Attendance, Academics, Calendar, Tasks, Analytics, Settings, Auth
│   ├── services/          # Pure database CRUD modules per domain (subjects.ts, lectures.ts, etc.)
│   ├── styles/            # index.css, tokens.css (dark default + light theme)
│   ├── types/             # TypeScript interfaces & generated Supabase DB types
│   └── utils/             # Pure calculation engines (attendanceEngine.ts, lectureGenerator.ts)
├── .env.example
└── vite.config.ts

## 3. Core Architectural Rules
1. **Strict Multi-User Isolation:** Every user-owned table has a `user_id` column referencing `auth.users(id)`. Supabase Row Level Security (RLS) is enabled on every table. Client-side filtering is never trusted for security.
2. **Atomic 5-Account Cap:** Enforced via a PostgreSQL `BEFORE INSERT` trigger on `auth.users` (or `profiles` coupled with an atomic transaction lock) so concurrent sign-ups cannot exceed 5 total registered accounts.
3. **Decoupled Timetable & Lectures:**
   - `timetable_entries` stores recurring weekly rules.
   - `lectures` stores actual dated lecture instances (generated, extra, cancelled, attended, missed).
   - Editing `timetable_entries` only regenerates *future* `pending` lectures; historical records (`present`, `absent`, `cancelled`) are never silently altered.
4. **Pure Calculation Engine:** All attendance percentages, safe-bunk counts, recovery counts, and semester-end projections live in pure, unit-tested TypeScript functions (`src/utils/attendanceEngine.ts`)—never scattered inside UI components.
5. **Scope Exclusions:** Study timers, weekly study-hour tracking, and time-logging analytics are explicitly excluded.

## 4. Routing Map
- Public: `/login`, `/signup`, `/reset-password`
- Protected (wrapped in AppShell):
  - `/` (Home Dashboard)
  - `/attendance`
  - `/academics`
  - `/calendar`
  - `/tasks`
  - `/analytics`
  - `/settings`