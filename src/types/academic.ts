export type HolidayType = 'public' | 'college' | 'personal' | 'day_off'

export type DayOfWeek = 1 | 2 | 3 | 4 | 5

export type LectureStatus = 'pending' | 'present' | 'absent' | 'cancelled'

export type AttendanceHealth = 'safe' | 'at_risk' | 'below'

export type TopicStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_revision'

export type AssessmentCategory =
  | 'quiz'
  | 'assignment'
  | 'mid_sem'
  | 'practical'
  | 'end_sem'
  | 'custom'

export type SyllabusUnit = {
  id: string
  user_id: string
  subject_id: string
  title: string
  sort_order: number
  created_at: string
}

export type SyllabusUnitInput = {
  subject_id: string
  title: string
  sort_order: number
}

export type SyllabusTopic = {
  id: string
  user_id: string
  unit_id: string
  subject_id: string
  title: string
  status: TopicStatus
  notes: string | null
  reference_url: string | null
  sort_order: number
  created_at: string
}

export type SyllabusTopicInput = {
  unit_id: string
  subject_id: string
  title: string
  status: TopicStatus
  notes: string | null
  reference_url: string | null
  sort_order: number
}

export type Revision = {
  id: string
  user_id: string
  semester_id: string
  subject_id: string
  topic_id: string
  scheduled_date: string // YYYY-MM-DD
  scheduled_time: string | null // Normalized HH:MM
  is_completed: boolean
  created_at: string
}

export type RevisionInput = {
  semester_id: string
  subject_id: string
  topic_id: string
  scheduled_date: string
  scheduled_time: string | null
  is_completed?: boolean
}

export type Assessment = {
  id: string
  user_id: string
  semester_id: string
  subject_id: string
  title: string
  category: AssessmentCategory
  max_marks: number
  obtained_marks: number
  weightage: number | null
  assessment_date: string | null // YYYY-MM-DD
  created_at: string
}

export type AssessmentInput = {
  semester_id: string
  subject_id: string
  title: string
  category: AssessmentCategory
  max_marks: number
  obtained_marks: number
  weightage: number | null
  assessment_date: string | null
}

export type AcademicsSectionErrors = {
  units: string | null
  topics: string | null
  revisions: string | null
  assessments: string | null
}

export type PriorityLevel = 'low' | 'medium' | 'high'

export type AssignmentStatus = 'not_started' | 'in_progress' | 'submitted' | 'completed'

export type Assignment = {
  id: string
  user_id: string
  semester_id: string
  subject_id: string
  title: string
  description: string | null
  due_at: string // UTC ISO TIMESTAMPTZ
  priority: PriorityLevel
  status: AssignmentStatus
  reference_url: string | null
  created_at: string
}

export type AssignmentInput = {
  semester_id: string
  subject_id: string
  title: string
  description: string | null
  due_at: string // UTC ISO TIMESTAMPTZ
  priority: PriorityLevel
  status: AssignmentStatus
  reference_url: string | null
}

export type Task = {
  id: string
  user_id: string
  semester_id: string
  subject_id: string | null
  title: string
  details: string | null
  due_date: string | null // YYYY-MM-DD
  priority: PriorityLevel
  is_completed: boolean
  created_at: string
}

export type TaskInput = {
  semester_id: string
  subject_id: string | null
  title: string
  details: string | null
  due_date: string | null // YYYY-MM-DD
  priority: PriorityLevel
  is_completed?: boolean
}

export type TasksSectionErrors = {
  assignments: string | null
  tasks: string | null
}

export type CalendarItemCategory =
  | 'lecture'
  | 'assignment'
  | 'task'
  | 'exam'
  | 'revision'
  | 'holiday'
  | 'event'
  | 'milestone'

export type CalendarEvent = {
  id: string
  user_id: string
  semester_id: string
  title: string
  event_date: string // YYYY-MM-DD
  start_time: string | null // Normalized HH:MM
  end_time: string | null // Normalized HH:MM
  description: string | null
  category: string
  color: string | null
  is_completed: boolean
  created_at: string
}

export type CalendarEventInput = {
  semester_id: string
  title: string
  event_date: string // YYYY-MM-DD
  start_time: string | null
  end_time: string | null
  description: string | null
  category: string
  color: string | null
  is_completed?: boolean
}

export type Semester = {
  id: string
  user_id: string
  name: string
  start_date: string
  end_date: string
  mid_sem_start: string | null
  end_sem_start: string | null
  is_active: boolean
  created_at: string
}

export type SemesterInput = {
  name: string
  start_date: string
  end_date: string
  mid_sem_start: string | null
  end_sem_start: string | null
  is_active?: boolean
}

export type Subject = {
  id: string
  user_id: string
  semester_id: string
  name: string
  code: string
  credits: number
  min_attendance_pct: number
  color: string
  faculty: string | null
  room: string | null
  created_at: string
}

export type SubjectInput = {
  semester_id: string
  name: string
  code: string
  credits: number
  min_attendance_pct: number
  color: string
  faculty: string | null
  room: string | null
}

export type TimetableEntry = {
  id: string
  user_id: string
  semester_id: string
  subject_id: string
  day_of_week: DayOfWeek
  start_time: string // Normalized HH:MM
  end_time: string // Normalized HH:MM
  room: string | null
  created_at: string
}

export type TimetableEntryInput = {
  semester_id: string
  subject_id: string
  day_of_week: DayOfWeek
  start_time: string
  end_time: string
  room: string | null
}

export type Holiday = {
  id: string
  user_id: string
  semester_id: string
  holiday_date: string
  title: string
  type: HolidayType
  created_at: string
}

export type HolidayInput = {
  semester_id: string
  holiday_date: string
  title: string
  type: HolidayType
}

export type Lecture = {
  id: string
  user_id: string
  semester_id: string
  subject_id: string
  timetable_entry_id: string | null
  lecture_date: string // YYYY-MM-DD
  start_time: string | null // Normalized HH:MM
  end_time: string | null // Normalized HH:MM
  is_extra: boolean
  status: LectureStatus
  notes: string | null
  created_at: string
}

export type ExtraLectureInput = {
  semester_id: string
  subject_id: string
  lecture_date: string
  start_time: string | null
  end_time: string | null
  status: LectureStatus
  notes: string | null
}

export type GeneratedLecturesResult = {
  insertedCount: number
  skippedExisting: number
  skippedHolidays: number
  lectures: Lecture[]
}

export type MarkDayOffResult = {
  holiday: Holiday
  cancelledCount: number
  partialError: string | null
}

export type SubjectAttendanceStats = {
  attended: number
  absent: number
  held: number
  cancelled: number
  pending: number
  currentPct: number
  targetPct: number
  health: AttendanceHealth
  safeBunks: number
  recoveryCount: number | null // null when mathematically unreachable (e.g., 100% target after an absence)
  projectedEndPct: number
  canReachTarget: boolean
}

export type AcademicSectionErrors = {
  semesters: string | null
  subjects: string | null
  timetable: string | null
  holidays: string | null
  lectures: string | null
}

export type ServiceResult<T = void> = {
  data: T | null
  error: string | null
}

export const SUBJECT_COLOR_PRESETS = [
  '#6EE755',
  '#4CE0F5',
  '#F7C948',
  '#FF7B72',
  '#A7F3A0',
  '#93C5FD',
  '#C4B5FD',
  '#FDBA74',
] as const
