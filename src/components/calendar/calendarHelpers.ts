import { isoToLocalDateTimeInput } from '../../services/assignments'
import { normalizeTimeToHHMM } from '../../services/timetable'
import type {
  Assessment,
  Assignment,
  CalendarEvent,
  CalendarItemCategory,
  Holiday,
  Lecture,
  Revision,
  Semester,
  Subject,
  SyllabusTopic,
  Task,
} from '../../types/academic'
import { formatLocalDateISO, parseLocalDate } from '../../utils/lectureGenerator'

export type UnifiedCalendarEntry = {
  id: string
  source:
    | 'event'
    | 'holiday'
    | 'milestone'
    | 'lecture'
    | 'assignment'
    | 'task'
    | 'revision'
    | 'assessment'
  filterCategory: CalendarItemCategory
  label: string
  date: string // YYYY-MM-DD (local)
  startTime: string | null // HH:MM
  endTime: string | null // HH:MM
  title: string
  subtitle: string | null
  description: string | null
  accentColor: string | null
  linkTo: string
  isCompleted: boolean
  lectureStatus?: Lecture['status']
  rawEvent?: CalendarEvent
}

export type MonthCell = {
  iso: string
  day: number
  inCurrentMonth: boolean
}

function safeOptionalTime(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null
  return normalizeTimeToHHMM(raw)
}

function capitalize(word: string): string {
  if (!word) return word
  return word.charAt(0).toUpperCase() + word.slice(1).replace(/_/g, ' ')
}

/** Builds a Monday-first month grid of local YYYY-MM-DD cells. */
export function buildMonthGrid(year: number, monthIndex: number): MonthCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1)
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  // Convert JS Sun=0..Sat=6 to Mon=0..Sun=6
  const leadingBlanks = (firstOfMonth.getDay() + 6) % 7

  const cells: MonthCell[] = []

  // Trailing days of previous month
  for (let i = leadingBlanks; i > 0; i--) {
    const d = new Date(year, monthIndex, 1 - i)
    cells.push({ iso: formatLocalDateISO(d), day: d.getDate(), inCurrentMonth: false })
  }

  // Days of current month
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day)
    cells.push({ iso: formatLocalDateISO(d), day, inCurrentMonth: true })
  }

  // Leading days of next month to complete the final 7-day row
  const trailingCount = (7 - (cells.length % 7)) % 7
  for (let i = 1; i <= trailingCount; i++) {
    const d = new Date(year, monthIndex + 1, i)
    cells.push({ iso: formatLocalDateISO(d), day: d.getDate(), inCurrentMonth: false })
  }

  return cells
}

/** Builds the 7 local YYYY-MM-DD dates (Mon–Sun) containing anchorIso. */
export function buildWeekDates(anchorIso: string): string[] {
  const anchor = parseLocalDate(anchorIso) ?? new Date()
  const mondayOffset = (anchor.getDay() + 6) % 7
  const dates: string[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - mondayOffset + i)
    dates.push(formatLocalDateISO(d))
  }
  return dates
}

export function getMonthPrefix(year: number, monthIndex: number): string {
  return `${String(year).padStart(4, '0')}-${String(monthIndex + 1).padStart(2, '0')}`
}

export function formatMonthHeading(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
}

export function aggregateCalendarEntries(params: {
  activeSemester: Semester | null
  subjects: Subject[]
  holidays: Holiday[]
  lectures: Lecture[]
  assignments: Assignment[]
  tasks: Task[]
  revisions: Revision[]
  topics: SyllabusTopic[]
  assessments: Assessment[]
  customEvents: CalendarEvent[]
}): UnifiedCalendarEntry[] {
  const {
    activeSemester,
    subjects,
    holidays,
    lectures,
    assignments,
    tasks,
    revisions,
    topics,
    assessments,
    customEvents,
  } = params

  const subjectsById = new Map(subjects.map((s) => [s.id, s]))
  const topicsById = new Map(topics.map((t) => [t.id, t]))
  const entries: UnifiedCalendarEntry[] = []

  // 1. Custom calendar events (always map to 'event' filter chip while displaying saved sub-category label)
  for (const ev of customEvents) {
    entries.push({
      id: `event:${ev.id}`,
      source: 'event',
      filterCategory: 'event',
      label: capitalize(ev.category || 'event'),
      date: ev.event_date,
      startTime: safeOptionalTime(ev.start_time),
      endTime: safeOptionalTime(ev.end_time),
      title: ev.title,
      subtitle: null,
      description: ev.description,
      accentColor: ev.color,
      linkTo: '/calendar',
      isCompleted: ev.is_completed,
      rawEvent: ev,
    })
  }

  // 2. Holidays & days off
  for (const hol of holidays) {
    entries.push({
      id: `holiday:${hol.id}`,
      source: 'holiday',
      filterCategory: 'holiday',
      label: capitalize(hol.type),
      date: hol.holiday_date,
      startTime: null,
      endTime: null,
      title: hol.title,
      subtitle: 'Non-teaching day',
      description: null,
      accentColor: null,
      linkTo: '/settings',
      isCompleted: false,
    })
  }

  // 3. Semester milestones
  if (activeSemester) {
    if (activeSemester.start_date) {
      entries.push({
        id: `milestone:start:${activeSemester.id}`,
        source: 'milestone',
        filterCategory: 'milestone',
        label: 'Milestone',
        date: activeSemester.start_date,
        startTime: null,
        endTime: null,
        title: `${activeSemester.name} Begins`,
        subtitle: 'Semester start',
        description: null,
        accentColor: null,
        linkTo: '/settings',
        isCompleted: false,
      })
    }
    if (activeSemester.end_date) {
      entries.push({
        id: `milestone:end:${activeSemester.id}`,
        source: 'milestone',
        filterCategory: 'milestone',
        label: 'Milestone',
        date: activeSemester.end_date,
        startTime: null,
        endTime: null,
        title: `${activeSemester.name} Ends`,
        subtitle: 'Semester end',
        description: null,
        accentColor: null,
        linkTo: '/settings',
        isCompleted: false,
      })
    }
    if (activeSemester.mid_sem_start) {
      entries.push({
        id: `exam:mid:${activeSemester.id}`,
        source: 'milestone',
        filterCategory: 'exam',
        label: 'Mid-Sem',
        date: activeSemester.mid_sem_start,
        startTime: null,
        endTime: null,
        title: 'Mid-Sem Examinations Begin',
        subtitle: activeSemester.name,
        description: null,
        accentColor: null,
        linkTo: '/settings',
        isCompleted: false,
      })
    }
    if (activeSemester.end_sem_start) {
      entries.push({
        id: `exam:end:${activeSemester.id}`,
        source: 'milestone',
        filterCategory: 'exam',
        label: 'End-Sem',
        date: activeSemester.end_sem_start,
        startTime: null,
        endTime: null,
        title: 'End-Sem Examinations Begin',
        subtitle: activeSemester.name,
        description: null,
        accentColor: null,
        linkTo: '/settings',
        isCompleted: false,
      })
    }
  }

  // 4. Lectures (scheduled + extra)
  for (const lec of lectures) {
    const sub = subjectsById.get(lec.subject_id)
    entries.push({
      id: `lecture:${lec.id}`,
      source: 'lecture',
      filterCategory: 'lecture',
      label: lec.is_extra ? `Extra · ${capitalize(lec.status)}` : capitalize(lec.status),
      date: lec.lecture_date,
      startTime: safeOptionalTime(lec.start_time),
      endTime: safeOptionalTime(lec.end_time),
      title: sub ? `${sub.code} · ${sub.name}` : 'Lecture',
      subtitle: sub?.room ?? null,
      description: lec.notes,
      accentColor: sub?.color ?? null,
      linkTo: '/attendance',
      isCompleted: lec.status === 'present',
      lectureStatus: lec.status,
    })
  }

  // 5. Assignments (convert UTC TIMESTAMPTZ due_at to local YYYY-MM-DD & HH:MM safely)
  for (const a of assignments) {
    const localInput = isoToLocalDateTimeInput(a.due_at)
    if (!localInput || localInput.length < 16) continue
    const localDate = localInput.slice(0, 10)
    const localTime = localInput.slice(11, 16)
    const sub = subjectsById.get(a.subject_id)

    entries.push({
      id: `assignment:${a.id}`,
      source: 'assignment',
      filterCategory: 'assignment',
      label: capitalize(a.status),
      date: localDate,
      startTime: localTime,
      endTime: null,
      title: a.title,
      subtitle: sub ? `${sub.code} · ${capitalize(a.priority)} priority` : null,
      description: a.description,
      accentColor: sub?.color ?? null,
      linkTo: '/tasks',
      isCompleted: a.status === 'submitted' || a.status === 'completed',
    })
  }

  // 6. Tasks with due_date (skip undated tasks)
  for (const t of tasks) {
    if (!t.due_date) continue
    const sub = t.subject_id ? subjectsById.get(t.subject_id) : undefined
    entries.push({
      id: `task:${t.id}`,
      source: 'task',
      filterCategory: 'task',
      label: t.is_completed ? 'Done' : capitalize(t.priority),
      date: t.due_date,
      startTime: null,
      endTime: null,
      title: t.title,
      subtitle: sub ? `${sub.code} · Task` : 'General task',
      description: t.details,
      accentColor: sub?.color ?? null,
      linkTo: '/tasks',
      isCompleted: t.is_completed,
    })
  }

  // 7. Revisions
  for (const rev of revisions) {
    const sub = subjectsById.get(rev.subject_id)
    const topic = topicsById.get(rev.topic_id)
    entries.push({
      id: `revision:${rev.id}`,
      source: 'revision',
      filterCategory: 'revision',
      label: rev.is_completed ? 'Revised' : 'Revision',
      date: rev.scheduled_date,
      startTime: safeOptionalTime(rev.scheduled_time),
      endTime: null,
      title: topic?.title ?? 'Scheduled revision',
      subtitle: sub ? `${sub.code} · ${sub.name}` : null,
      description: null,
      accentColor: sub?.color ?? null,
      linkTo: '/academics',
      isCompleted: rev.is_completed,
    })
  }

  // 8. Assessments with assessment_date (skip undated assessments)
  for (const asmt of assessments) {
    if (!asmt.assessment_date) continue
    const sub = subjectsById.get(asmt.subject_id)
    entries.push({
      id: `assessment:${asmt.id}`,
      source: 'assessment',
      filterCategory: 'exam',
      label: capitalize(asmt.category),
      date: asmt.assessment_date,
      startTime: null,
      endTime: null,
      title: asmt.title,
      subtitle: `${sub ? `${sub.code} · ` : ''}${Number(asmt.obtained_marks)}/${Number(asmt.max_marks)} marks`,
      description: null,
      accentColor: sub?.color ?? null,
      linkTo: '/academics',
      isCompleted: false,
    })
  }

  // Sort chronologically: date asc, all-day/timed order, title
  return entries.sort((a, b) => {
    const byDate = a.date.localeCompare(b.date)
    if (byDate !== 0) return byDate
    const at = a.startTime ?? '00:00'
    const bt = b.startTime ?? '00:00'
    const byTime = at.localeCompare(bt)
    if (byTime !== 0) return byTime
    return a.title.localeCompare(b.title)
  })
}
