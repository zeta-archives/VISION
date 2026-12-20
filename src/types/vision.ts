export type AttendanceStatus = 'present' | 'absent' | 'cancelled' | 'pending'

export type AttendanceHealth = 'safe' | 'at_risk' | 'below'

export type TopicStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_revision'

export type PriorityLevel = 'low' | 'medium' | 'high'

export type AssignmentStatus = 'not_started' | 'in_progress' | 'submitted' | 'completed'

export type AssessmentCategory = 'quiz' | 'assignment' | 'mid_sem' | 'practical' | 'end_sem' | 'custom'

export type CalendarCategory = 'lecture' | 'assignment' | 'exam' | 'revision' | 'holiday' | 'event'

export type HolidayType = 'public' | 'college' | 'personal' | 'day_off'

export type SemesterInfo = {
  id: string
  name: string
  shortLabel: string
  currentWeek: number
  totalWeeks: number
  startDate: string
  endDate: string
  daysRemaining: number
  midSemStart: string
  endSemStart: string
  defaultAttendanceTarget: number
  workingDays: number[]
}

export type MockUser = {
  name: string
  initials: string
  email: string
  program: string
}

export type SubjectSummary = {
  id: string
  code: string
  name: string
  credits: number
  minAttendancePct: number
  color: string
  faculty: string
  room: string
  attended: number
  held: number
  cancelled: number
  remainingPlanned: number
  syllabusPct: number
}

export type TimetableSlot = {
  id: string
  subjectId: string
  dayOfWeek: 1 | 2 | 3 | 4 | 5
  startTime: string
  endTime: string
  room: string
}

export type LectureRecord = {
  id: string
  subjectId: string
  date: string
  displayDate: string
  startTime: string
  endTime: string
  room: string
  status: AttendanceStatus
  isExtra?: boolean
  notes?: string
}

export type SyllabusTopic = {
  id: string
  title: string
  status: TopicStatus
  notes?: string
  referenceUrl?: string
}

export type SyllabusUnit = {
  id: string
  subjectId: string
  title: string
  topics: SyllabusTopic[]
}

export type RevisionItem = {
  id: string
  subjectId: string
  topicTitle: string
  scheduledDate: string
  displayDate: string
  scheduledTime: string
  isCompleted: boolean
}

export type TaskItem = {
  id: string
  kind: 'assignment' | 'task'
  subjectId: string | null
  title: string
  details: string
  dueDate: string
  dueTime?: string
  displayDue: string
  priority: PriorityLevel
  status: AssignmentStatus
  isOverdue: boolean
  isCompleted: boolean
}

export type AssessmentRecord = {
  id: string
  subjectId: string
  title: string
  category: AssessmentCategory
  maxMarks: number
  obtainedMarks: number
  weightage: number | null
  assessmentDate: string
}

export type CalendarEventItem = {
  id: string
  title: string
  date: string
  startTime?: string
  endTime?: string
  category: CalendarCategory
  subjectId?: string
  description: string
  location?: string
}

export type HolidayItem = {
  id: string
  date: string
  displayDate: string
  title: string
  type: HolidayType
}

export type AttendanceTrendPoint = {
  label: string
  overallPct: number
}

export type HeatmapDay = {
  date: string
  label: string
  level: 0 | 1 | 2 | 3 | 4
  statusSummary: string
}
