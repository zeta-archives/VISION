GRANT USAGE ON SCHEMA public TO authenticated;

-- Profiles: read own row, edit only user-editable columns
REVOKE ALL ON TABLE public.profiles FROM anon;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (full_name, default_attendance_target, theme_preference)
  ON TABLE public.profiles TO authenticated;

-- Remaining 12 user-owned tables (still protected by per-user RLS policies)
REVOKE ALL ON TABLE
  public.semesters,
  public.subjects,
  public.timetable_entries,
  public.holidays,
  public.lectures,
  public.syllabus_units,
  public.syllabus_topics,
  public.revisions,
  public.assignments,
  public.tasks,
  public.assessments,
  public.calendar_events
FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.semesters,
  public.subjects,
  public.timetable_entries,
  public.holidays,
  public.lectures,
  public.syllabus_units,
  public.syllabus_topics,
  public.revisions,
  public.assignments,
  public.tasks,
  public.assessments,
  public.calendar_events
TO authenticated;