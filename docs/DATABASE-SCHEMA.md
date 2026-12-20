# VISION — Database Schema & Security Design (PostgreSQL / Supabase)

## 1. Security & Multi-User Rules
- **RLS Enabled:** Every table in `public` has `ENABLE ROW LEVEL SECURITY`.
- **Standard Ownership Policy:** For all user-owned tables, `SELECT`, `INSERT`, `UPDATE`, and `DELETE` require `auth.uid() = user_id`.
- **Cascade Deletion:** Deleting a user from `auth.users` cascades cleanly to `profiles` and all owned academic records.
- **Atomic 5-Account Cap:** A `SECURITY DEFINER` trigger function acquires a transaction-level advisory lock (`pg_advisory_xact_lock`), counts existing rows in `auth.users`, and raises an exception (`'Registration limit of 5 accounts reached'`) if `count >= 5`.

## 2. Core Tables

### `profiles`
- `id` (UUID, PK, FK -> `auth.users.id` ON DELETE CASCADE)
- `full_name` (TEXT, NOT NULL)
- `default_attendance_target` (NUMERIC(5,2), DEFAULT 75.00)
- `theme_preference` (TEXT, DEFAULT 'dark')
- `created_at` (TIMESTAMPTZ, DEFAULT now())

### `semesters`
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE, NOT NULL)
- `name` (TEXT, NOT NULL) — e.g., "Semester 2 (Spring 2027)"
- `start_date` (DATE, NOT NULL)
- `end_date` (DATE, NOT NULL)
- `mid_sem_start` (DATE, NULLABLE)
- `end_sem_start` (DATE, NULLABLE)
- `is_active` (BOOLEAN, DEFAULT false)
- `created_at` (TIMESTAMPTZ)

### `subjects`
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE, NOT NULL)
- `semester_id` (UUID, FK -> `semesters.id` ON DELETE CASCADE, NOT NULL)
- `name` (TEXT, NOT NULL)
- `code` (TEXT, NOT NULL)
- `credits` (NUMERIC(3,1), DEFAULT 3.0)
- `min_attendance_pct` (NUMERIC(5,2), DEFAULT 75.00) — Overridable per subject
- `color` (TEXT, DEFAULT '#6EE755')
- `faculty` (TEXT, NULLABLE)
- `room` (TEXT, NULLABLE)

### `timetable_entries` (Recurring Weekly Rules)
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE, NOT NULL)
- `semester_id` (UUID, FK -> `semesters.id` ON DELETE CASCADE, NOT NULL)
- `subject_id` (UUID, FK -> `subjects.id` ON DELETE CASCADE, NOT NULL)
- `day_of_week` (SMALLINT, CHECK 1..5) — 1=Mon ... 5=Fri (Sat/Sun excluded by default)
- `start_time` (TIME, NOT NULL)
- `end_time` (TIME, NOT NULL)
- `room` (TEXT, NULLABLE)

### `holidays`
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE, NOT NULL)
- `semester_id` (UUID, FK -> `semesters.id` ON DELETE CASCADE, NOT NULL)
- `holiday_date` (DATE, NOT NULL)
- `title` (TEXT, NOT NULL)
- `type` (TEXT: 'public' | 'college' | 'personal' | 'day_off')
- UNIQUE(`semester_id`, `holiday_date`)

### `lectures` (Actual Dated Occurrences & Attendance)
- `id` (UUID, PK)
- `user_id` (UUID, FK -> `auth.users.id` ON DELETE CASCADE, NOT NULL)
- `semester_id` (UUID, FK -> `semesters.id` ON DELETE CASCADE, NOT NULL)
- `subject_id` (UUID, FK -> `subjects.id` ON DELETE CASCADE, NOT NULL)
- `timetable_entry_id` (UUID, FK -> `timetable_entries.id` ON DELETE SET NULL, NULLABLE)
- `lecture_date` (DATE, NOT NULL)
- `start_time` (TIME, NULLABLE)
- `end_time` (TIME, NULLABLE)
- `is_extra` (BOOLEAN, DEFAULT false)
- `status` (TEXT, CHECK IN ('pending', 'present', 'absent', 'cancelled'), DEFAULT 'pending')
- `notes` (TEXT, NULLABLE)
- *Index:* `(user_id, semester_id, lecture_date)` and `(subject_id, status)`

### `syllabus_units` & `syllabus_topics`
- `syllabus_units`: `id`, `user_id`, `subject_id`, `title`, `sort_order`
- `syllabus_topics`: `id`, `user_id`, `unit_id`, `subject_id`, `title`, `status` ('not_started' | 'in_progress' | 'completed' | 'needs_revision'), `notes`, `reference_url`, `sort_order`

### `revisions`
- `id`, `user_id`, `semester_id`, `subject_id`, `topic_id` (FK -> `syllabus_topics.id`), `scheduled_date`, `scheduled_time`, `is_completed`

### `assignments`
- `id`, `user_id`, `semester_id`, `subject_id`, `title`, `description`, `due_at` (TIMESTAMPTZ), `priority` ('low' | 'medium' | 'high'), `status` ('not_started' | 'in_progress' | 'submitted' | 'completed'), `reference_url`

### `tasks`
- `id`, `user_id`, `semester_id`, `subject_id` (NULLABLE), `title`, `details`, `due_date`, `priority`, `is_completed`

### `assessments` (Marks & Grades)
- `id`, `user_id`, `semester_id`, `subject_id`, `title`, `category` ('quiz' | 'assignment' | 'mid_sem' | 'practical' | 'end_sem' | 'custom'), `max_marks` (NUMERIC), `obtained_marks` (NUMERIC), `weightage` (NUMERIC, NULLABLE), `assessment_date` (DATE)

### `calendar_events`
- `id`, `user_id`, `semester_id`, `title`, `event_date`, `start_time`, `end_time`, `description`, `category`, `color`, `is_completed`