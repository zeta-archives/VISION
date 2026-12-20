-- =============================================================================
-- VISION — Phase 3A Initial Database Schema, RLS, Triggers & Account Cap
-- File: supabase/migrations/001_initial_schema.sql
--
-- Notes:
--   - Designed to be idempotency-friendly (IF NOT EXISTS / DROP ... IF EXISTS).
--   - Strict multi-user isolation via Row Level Security (RLS) on every table.
--   - Atomic 5-account registration cap enforced at the database layer.
--   - Single-column nullable FKs on lectures.timetable_entry_id and
--     tasks.subject_id prevent ON DELETE SET NULL from touching user_id.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABLES & CONSTRAINTS
-- -----------------------------------------------------------------------------

-- 1.1 User Profiles (1:1 with auth.users; auto-created by trigger)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  default_attendance_target NUMERIC(5,2) NOT NULL DEFAULT 75.00
    CHECK (default_attendance_target >= 0 AND default_attendance_target <= 100),
  theme_preference TEXT NOT NULL DEFAULT 'dark'
    CHECK (theme_preference IN ('dark', 'light')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.2 Semesters (at most one active semester per user)
CREATE TABLE IF NOT EXISTS public.semesters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  mid_sem_start DATE,
  end_sem_start DATE,
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT semesters_date_order CHECK (end_date >= start_date)
);

-- 1.3 Subjects (per-subject attendance threshold defaults to 75%)
CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  credits NUMERIC(3,1) NOT NULL DEFAULT 3.0 CHECK (credits >= 0),
  min_attendance_pct NUMERIC(5,2) NOT NULL DEFAULT 75.00
    CHECK (min_attendance_pct >= 0 AND min_attendance_pct <= 100),
  color TEXT NOT NULL DEFAULT '#6EE755',
  faculty TEXT,
  room TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.4 Recurring Weekly Timetable Rules (Mon=1 .. Fri=5)
CREATE TABLE IF NOT EXISTS public.timetable_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 1 AND 5),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  room TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT timetable_entries_time_order CHECK (end_time > start_time)
);

-- 1.5 Holidays & Non-Teaching Days
CREATE TABLE IF NOT EXISTS public.holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  holiday_date DATE NOT NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('public', 'college', 'personal', 'day_off')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT holidays_unique_semester_date UNIQUE (semester_id, holiday_date)
);

-- 1.6 Actual Dated Lecture Occurrences & Attendance Records
-- timetable_entry_id is kept as a single-column nullable FK (ON DELETE SET NULL)
-- so deleting a recurring timetable rule never attempts to null out user_id.
CREATE TABLE IF NOT EXISTS public.lectures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  timetable_entry_id UUID REFERENCES public.timetable_entries(id) ON DELETE SET NULL,
  lecture_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  is_extra BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'present', 'absent', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT lectures_time_order
    CHECK (end_time IS NULL OR start_time IS NULL OR end_time > start_time)
);

-- 1.7 Syllabus Units
CREATE TABLE IF NOT EXISTS public.syllabus_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.8 Syllabus Topics
CREATE TABLE IF NOT EXISTS public.syllabus_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  unit_id UUID NOT NULL REFERENCES public.syllabus_units(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'in_progress', 'completed', 'needs_revision')),
  notes TEXT,
  reference_url TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.9 Scheduled Revisions
CREATE TABLE IF NOT EXISTS public.revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES public.syllabus_topics(id) ON DELETE CASCADE,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.10 Assignments
CREATE TABLE IF NOT EXISTS public.assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  due_at TIMESTAMPTZ NOT NULL,
  priority TEXT NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high')),
  status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'in_progress', 'submitted', 'completed')),
  reference_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.11 General Tasks
-- subject_id is a single-column nullable FK (ON DELETE SET NULL) so deleting
-- a subject detaches the task without touching user_id.
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  details TEXT,
  due_date DATE,
  priority TEXT NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high')),
  is_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.12 Assessments (Marks & Optional Weightage)
CREATE TABLE IF NOT EXISTS public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL
    CHECK (category IN ('quiz', 'assignment', 'mid_sem', 'practical', 'end_sem', 'custom')),
  max_marks NUMERIC(7,2) NOT NULL CHECK (max_marks > 0),
  obtained_marks NUMERIC(7,2) NOT NULL,
  weightage NUMERIC(5,2) CHECK (weightage IS NULL OR (weightage >= 0 AND weightage <= 100)),
  assessment_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT assessments_marks_range
    CHECK (obtained_marks >= 0 AND obtained_marks <= max_marks)
);

-- 1.13 Custom Calendar Events
CREATE TABLE IF NOT EXISTS public.calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  semester_id UUID NOT NULL REFERENCES public.semesters(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'event',
  color TEXT,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT calendar_events_time_order
    CHECK (end_time IS NULL OR start_time IS NULL OR end_time >= start_time)
);

-- -----------------------------------------------------------------------------
-- 2. INDEXES & PARTIAL UNIQUE CONSTRAINTS
-- -----------------------------------------------------------------------------

-- At most one active semester per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_semesters_one_active_per_user
  ON public.semesters (user_id)
  WHERE is_active = true;

-- Prevent duplicate generated lectures while allowing multiple distinct slots
-- of the same subject on one day and arbitrary extra lectures
CREATE UNIQUE INDEX IF NOT EXISTS idx_lectures_unique_scheduled_instance
  ON public.lectures (semester_id, timetable_entry_id, lecture_date)
  WHERE timetable_entry_id IS NOT NULL AND is_extra = false;

-- Ownership & query performance indexes
CREATE INDEX IF NOT EXISTS idx_semesters_user_id
  ON public.semesters (user_id);

CREATE INDEX IF NOT EXISTS idx_subjects_user_semester
  ON public.subjects (user_id, semester_id);

CREATE INDEX IF NOT EXISTS idx_timetable_entries_user_semester_day
  ON public.timetable_entries (user_id, semester_id, day_of_week);

CREATE INDEX IF NOT EXISTS idx_timetable_entries_subject
  ON public.timetable_entries (subject_id);

CREATE INDEX IF NOT EXISTS idx_holidays_user_semester_date
  ON public.holidays (user_id, semester_id, holiday_date);

CREATE INDEX IF NOT EXISTS idx_lectures_user_semester_date
  ON public.lectures (user_id, semester_id, lecture_date);

CREATE INDEX IF NOT EXISTS idx_lectures_subject_status
  ON public.lectures (subject_id, status);

CREATE INDEX IF NOT EXISTS idx_lectures_timetable_entry
  ON public.lectures (timetable_entry_id)
  WHERE timetable_entry_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_syllabus_units_user_subject
  ON public.syllabus_units (user_id, subject_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_syllabus_topics_user_unit
  ON public.syllabus_topics (user_id, unit_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_syllabus_topics_subject_status
  ON public.syllabus_topics (subject_id, status);

CREATE INDEX IF NOT EXISTS idx_revisions_user_semester_date
  ON public.revisions (user_id, semester_id, scheduled_date);

CREATE INDEX IF NOT EXISTS idx_revisions_topic
  ON public.revisions (topic_id);

CREATE INDEX IF NOT EXISTS idx_assignments_user_semester_due
  ON public.assignments (user_id, semester_id, due_at);

CREATE INDEX IF NOT EXISTS idx_assignments_subject
  ON public.assignments (subject_id);

CREATE INDEX IF NOT EXISTS idx_tasks_user_semester_due
  ON public.tasks (user_id, semester_id, due_date);

CREATE INDEX IF NOT EXISTS idx_tasks_subject
  ON public.tasks (subject_id)
  WHERE subject_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_assessments_user_semester_subject
  ON public.assessments (user_id, semester_id, subject_id);

CREATE INDEX IF NOT EXISTS idx_calendar_events_user_semester_date
  ON public.calendar_events (user_id, semester_id, event_date);

-- -----------------------------------------------------------------------------
-- 3. ENABLE ROW LEVEL SECURITY ON EVERY PUBLIC TABLE
-- -----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lectures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.syllabus_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 4. RLS POLICIES (Per-operation ownership + cross-user FK protection)
-- -----------------------------------------------------------------------------
-- Security notes:
--   - Using (select auth.uid()) caches auth.uid() per statement (initplan).
--   - INSERT / UPDATE WITH CHECK clauses verify both direct ownership and that
--     every referenced parent FK belongs to the same authenticated user (and
--     matches the parent semester/subject where applicable).
--   - Nullable FKs (lectures.timetable_entry_id, tasks.subject_id) explicitly
--     allow NULL so extra lectures and general tasks remain valid.

-- 4.1 profiles (created by trigger, deleted via delete_own_account RPC)
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (select auth.uid()));

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

-- 4.2 semesters
DROP POLICY IF EXISTS semesters_select_own ON public.semesters;
CREATE POLICY semesters_select_own ON public.semesters
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS semesters_insert_own ON public.semesters;
CREATE POLICY semesters_insert_own ON public.semesters
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS semesters_update_own ON public.semesters;
CREATE POLICY semesters_update_own ON public.semesters
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS semesters_delete_own ON public.semesters;
CREATE POLICY semesters_delete_own ON public.semesters
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.3 subjects
DROP POLICY IF EXISTS subjects_select_own ON public.subjects;
CREATE POLICY subjects_select_own ON public.subjects
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS subjects_insert_own ON public.subjects;
CREATE POLICY subjects_insert_own ON public.subjects
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = subjects.semester_id
        AND sem.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS subjects_update_own ON public.subjects;
CREATE POLICY subjects_update_own ON public.subjects
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = subjects.semester_id
        AND sem.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS subjects_delete_own ON public.subjects;
CREATE POLICY subjects_delete_own ON public.subjects
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.4 timetable_entries
DROP POLICY IF EXISTS timetable_entries_select_own ON public.timetable_entries;
CREATE POLICY timetable_entries_select_own ON public.timetable_entries
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS timetable_entries_insert_own ON public.timetable_entries;
CREATE POLICY timetable_entries_insert_own ON public.timetable_entries
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = timetable_entries.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = timetable_entries.subject_id
        AND sub.semester_id = timetable_entries.semester_id
        AND sub.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS timetable_entries_update_own ON public.timetable_entries;
CREATE POLICY timetable_entries_update_own ON public.timetable_entries
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = timetable_entries.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = timetable_entries.subject_id
        AND sub.semester_id = timetable_entries.semester_id
        AND sub.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS timetable_entries_delete_own ON public.timetable_entries;
CREATE POLICY timetable_entries_delete_own ON public.timetable_entries
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.5 holidays
DROP POLICY IF EXISTS holidays_select_own ON public.holidays;
CREATE POLICY holidays_select_own ON public.holidays
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS holidays_insert_own ON public.holidays;
CREATE POLICY holidays_insert_own ON public.holidays
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = holidays.semester_id
        AND sem.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS holidays_update_own ON public.holidays;
CREATE POLICY holidays_update_own ON public.holidays
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = holidays.semester_id
        AND sem.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS holidays_delete_own ON public.holidays;
CREATE POLICY holidays_delete_own ON public.holidays
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.6 lectures (timetable_entry_id may be NULL for extra/detached lectures)
DROP POLICY IF EXISTS lectures_select_own ON public.lectures;
CREATE POLICY lectures_select_own ON public.lectures
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS lectures_insert_own ON public.lectures;
CREATE POLICY lectures_insert_own ON public.lectures
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = lectures.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = lectures.subject_id
        AND sub.semester_id = lectures.semester_id
        AND sub.user_id = (select auth.uid())
    )
    AND (
      lectures.timetable_entry_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.timetable_entries te
        WHERE te.id = lectures.timetable_entry_id
          AND te.semester_id = lectures.semester_id
          AND te.subject_id = lectures.subject_id
          AND te.user_id = (select auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS lectures_update_own ON public.lectures;
CREATE POLICY lectures_update_own ON public.lectures
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = lectures.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = lectures.subject_id
        AND sub.semester_id = lectures.semester_id
        AND sub.user_id = (select auth.uid())
    )
    AND (
      lectures.timetable_entry_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.timetable_entries te
        WHERE te.id = lectures.timetable_entry_id
          AND te.semester_id = lectures.semester_id
          AND te.subject_id = lectures.subject_id
          AND te.user_id = (select auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS lectures_delete_own ON public.lectures;
CREATE POLICY lectures_delete_own ON public.lectures
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.7 syllabus_units
DROP POLICY IF EXISTS syllabus_units_select_own ON public.syllabus_units;
CREATE POLICY syllabus_units_select_own ON public.syllabus_units
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS syllabus_units_insert_own ON public.syllabus_units;
CREATE POLICY syllabus_units_insert_own ON public.syllabus_units
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = syllabus_units.subject_id
        AND sub.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS syllabus_units_update_own ON public.syllabus_units;
CREATE POLICY syllabus_units_update_own ON public.syllabus_units
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = syllabus_units.subject_id
        AND sub.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS syllabus_units_delete_own ON public.syllabus_units;
CREATE POLICY syllabus_units_delete_own ON public.syllabus_units
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.8 syllabus_topics
DROP POLICY IF EXISTS syllabus_topics_select_own ON public.syllabus_topics;
CREATE POLICY syllabus_topics_select_own ON public.syllabus_topics
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS syllabus_topics_insert_own ON public.syllabus_topics;
CREATE POLICY syllabus_topics_insert_own ON public.syllabus_topics
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = syllabus_topics.subject_id
        AND sub.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.syllabus_units u
      WHERE u.id = syllabus_topics.unit_id
        AND u.subject_id = syllabus_topics.subject_id
        AND u.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS syllabus_topics_update_own ON public.syllabus_topics;
CREATE POLICY syllabus_topics_update_own ON public.syllabus_topics
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = syllabus_topics.subject_id
        AND sub.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.syllabus_units u
      WHERE u.id = syllabus_topics.unit_id
        AND u.subject_id = syllabus_topics.subject_id
        AND u.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS syllabus_topics_delete_own ON public.syllabus_topics;
CREATE POLICY syllabus_topics_delete_own ON public.syllabus_topics
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.9 revisions
DROP POLICY IF EXISTS revisions_select_own ON public.revisions;
CREATE POLICY revisions_select_own ON public.revisions
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS revisions_insert_own ON public.revisions;
CREATE POLICY revisions_insert_own ON public.revisions
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = revisions.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = revisions.subject_id
        AND sub.semester_id = revisions.semester_id
        AND sub.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.syllabus_topics tp
      WHERE tp.id = revisions.topic_id
        AND tp.subject_id = revisions.subject_id
        AND tp.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS revisions_update_own ON public.revisions;
CREATE POLICY revisions_update_own ON public.revisions
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = revisions.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = revisions.subject_id
        AND sub.semester_id = revisions.semester_id
        AND sub.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.syllabus_topics tp
      WHERE tp.id = revisions.topic_id
        AND tp.subject_id = revisions.subject_id
        AND tp.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS revisions_delete_own ON public.revisions;
CREATE POLICY revisions_delete_own ON public.revisions
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.10 assignments
DROP POLICY IF EXISTS assignments_select_own ON public.assignments;
CREATE POLICY assignments_select_own ON public.assignments
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS assignments_insert_own ON public.assignments;
CREATE POLICY assignments_insert_own ON public.assignments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = assignments.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = assignments.subject_id
        AND sub.semester_id = assignments.semester_id
        AND sub.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS assignments_update_own ON public.assignments;
CREATE POLICY assignments_update_own ON public.assignments
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = assignments.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = assignments.subject_id
        AND sub.semester_id = assignments.semester_id
        AND sub.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS assignments_delete_own ON public.assignments;
CREATE POLICY assignments_delete_own ON public.assignments
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.11 tasks (subject_id may be NULL for general semester tasks)
DROP POLICY IF EXISTS tasks_select_own ON public.tasks;
CREATE POLICY tasks_select_own ON public.tasks
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS tasks_insert_own ON public.tasks;
CREATE POLICY tasks_insert_own ON public.tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = tasks.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND (
      tasks.subject_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.subjects sub
        WHERE sub.id = tasks.subject_id
          AND sub.semester_id = tasks.semester_id
          AND sub.user_id = (select auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS tasks_update_own ON public.tasks;
CREATE POLICY tasks_update_own ON public.tasks
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = tasks.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND (
      tasks.subject_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.subjects sub
        WHERE sub.id = tasks.subject_id
          AND sub.semester_id = tasks.semester_id
          AND sub.user_id = (select auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS tasks_delete_own ON public.tasks;
CREATE POLICY tasks_delete_own ON public.tasks
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.12 assessments
DROP POLICY IF EXISTS assessments_select_own ON public.assessments;
CREATE POLICY assessments_select_own ON public.assessments
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS assessments_insert_own ON public.assessments;
CREATE POLICY assessments_insert_own ON public.assessments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = assessments.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = assessments.subject_id
        AND sub.semester_id = assessments.semester_id
        AND sub.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS assessments_update_own ON public.assessments;
CREATE POLICY assessments_update_own ON public.assessments
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = assessments.semester_id
        AND sem.user_id = (select auth.uid())
    )
    AND EXISTS (
      SELECT 1 FROM public.subjects sub
      WHERE sub.id = assessments.subject_id
        AND sub.semester_id = assessments.semester_id
        AND sub.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS assessments_delete_own ON public.assessments;
CREATE POLICY assessments_delete_own ON public.assessments
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- 4.13 calendar_events
DROP POLICY IF EXISTS calendar_events_select_own ON public.calendar_events;
CREATE POLICY calendar_events_select_own ON public.calendar_events
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS calendar_events_insert_own ON public.calendar_events;
CREATE POLICY calendar_events_insert_own ON public.calendar_events
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = calendar_events.semester_id
        AND sem.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS calendar_events_update_own ON public.calendar_events;
CREATE POLICY calendar_events_update_own ON public.calendar_events
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.semesters sem
      WHERE sem.id = calendar_events.semester_id
        AND sem.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS calendar_events_delete_own ON public.calendar_events;
CREATE POLICY calendar_events_delete_own ON public.calendar_events
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- 5. TRIGGERS & SECURITY-DEFINER FUNCTIONS
-- -----------------------------------------------------------------------------

-- 5.1 Atomic 5-account registration cap (BEFORE INSERT ON auth.users)
-- Transaction-level advisory lock serializes concurrent sign-ups so two
-- parallel requests cannot push total registered accounts past 5.
CREATE OR REPLACE FUNCTION public.enforce_five_account_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_account_count BIGINT;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(8429103746519201);

  SELECT pg_catalog.count(*) INTO v_account_count
  FROM auth.users;

  IF v_account_count >= 5 THEN
    RAISE EXCEPTION 'Registration limit of 5 accounts reached.'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_five_account_limit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_five_account_limit ON auth.users;
CREATE TRIGGER trg_enforce_five_account_limit
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_five_account_limit();

-- 5.2 Automatic profile creation (AFTER INSERT ON auth.users)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(pg_catalog.btrim(NEW.raw_user_meta_data->>'full_name'), ''),
      NULLIF(pg_catalog.split_part(NEW.email, '@', 1), ''),
      'Student'
    )
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_handle_new_user ON auth.users;
CREATE TRIGGER trg_handle_new_user
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 5.3 Public registration-availability check (exposes ZERO user details)
CREATE OR REPLACE FUNCTION public.is_registration_open()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT (SELECT pg_catalog.count(*) FROM auth.users) < 5;
$$;

REVOKE ALL ON FUNCTION public.is_registration_open() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_registration_open() TO anon, authenticated;

-- 5.4 Safe self-service account deletion (cascades to profiles & owned rows)
CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  v_user_id := (SELECT auth.uid());

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to delete an account.'
      USING ERRCODE = '28000';
  END IF;

  DELETE FROM auth.users
  WHERE id = v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;
