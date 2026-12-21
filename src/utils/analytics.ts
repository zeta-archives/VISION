import type {
  Assessment,
  AssessmentCategory,
  Assignment,
  Lecture,
  Revision,
  Subject,
  SyllabusTopic,
  Task,
} from '../types/academic'
import { parseLocalDate } from './lectureGenerator'

export type MonthlyAttendancePoint = {
  monthKey: string // YYYY-MM
  label: string // e.g., "Dec 26"
  attended: number
  absent: number
  held: number
  periodPct: number
  cumulativePct: number
}

export type SubjectSyllabusBreakdown = {
  subject: Subject
  completed: number
  inProgress: number
  needsRevision: number
  notStarted: number
  total: number
  completionPct: number
}

export type WorkExecutionSummary = {
  assignmentsTotal: number
  assignmentsNotStarted: number
  assignmentsInProgress: number
  assignmentsSubmitted: number
  assignmentsCompleted: number
  assignmentsDone: number
  assignmentsOverdue: number
  tasksTotal: number
  tasksCompleted: number
  tasksUpcoming: number
  tasksOverdue: number
  revisionsTotal: number
  revisionsCompleted: number
  revisionsUpcoming: number
  revisionsOverdue: number
  totalWorkItems: number
  completedWorkItems: number
  totalOverdueWorkItems: number
  workCompletionPct: number | null // null when totalWorkItems === 0
}

export type AssessmentGroupSummary = {
  key: string
  label: string
  count: number
  obtainedTotal: number
  maxTotal: number
  avgPct: number
  weightedEarned: number | null
  weightedPossible: number
}

export type AssessmentsSummary = {
  count: number
  averagePct: number | null // plain average of (obtained / max) * 100
  weightedEarned: number | null
  weightedPossible: number // sum of configured weightages > 0
  bySubject: AssessmentGroupSummary[]
  byCategory: AssessmentGroupSummary[]
}

const CATEGORY_LABELS: Record<AssessmentCategory, string> = {
  quiz: 'Quiz',
  assignment: 'Assignment',
  mid_sem: 'Mid-Sem',
  practical: 'Practical / Lab',
  end_sem: 'End-Sem',
  custom: 'Custom',
}

/**
 * Groups held lectures (present + absent ONLY) by local YYYY-MM month key,
 * returning both period % and running cumulative %.
 */
export function computeAttendanceTrendByMonth(
  lectures: Pick<Lecture, 'lecture_date' | 'status'>[],
): MonthlyAttendancePoint[] {
  const map = new Map<string, { attended: number; absent: number }>()

  for (const lec of lectures) {
    if (lec.status !== 'present' && lec.status !== 'absent') continue
    const parsed = parseLocalDate(lec.lecture_date)
    if (!parsed) continue
    const monthKey = `${String(parsed.getFullYear()).padStart(4, '0')}-${String(parsed.getMonth() + 1).padStart(2, '0')}`
    const bucket = map.get(monthKey) ?? { attended: 0, absent: 0 }
    if (lec.status === 'present') bucket.attended += 1
    else bucket.absent += 1
    map.set(monthKey, bucket)
  }

  const keys = Array.from(map.keys()).sort((a, b) => a.localeCompare(b))
  let cumAttended = 0
  let cumHeld = 0

  return keys.map((monthKey) => {
    const bucket = map.get(monthKey)!
    const held = bucket.attended + bucket.absent
    cumAttended += bucket.attended
    cumHeld += held

    const parsed = parseLocalDate(`${monthKey}-01`)
    const label = parsed
      ? parsed.toLocaleDateString(undefined, { month: 'short', year: '2-digit' })
      : monthKey

    return {
      monthKey,
      label,
      attended: bucket.attended,
      absent: bucket.absent,
      held,
      periodPct: held > 0 ? Number(((bucket.attended / held) * 100).toFixed(1)) : 0,
      cumulativePct: cumHeld > 0 ? Number(((cumAttended / cumHeld) * 100).toFixed(1)) : 0,
    }
  })
}

export function computeSyllabusBreakdown(
  subjects: Subject[],
  topics: SyllabusTopic[],
): {
  bySubject: SubjectSyllabusBreakdown[]
  totals: {
    completed: number
    inProgress: number
    needsRevision: number
    notStarted: number
    total: number
    completionPct: number | null
  }
} {
  let totalCompleted = 0
  let totalInProgress = 0
  let totalNeedsRevision = 0
  let totalNotStarted = 0

  const bySubject: SubjectSyllabusBreakdown[] = subjects.map((subject) => {
    let completed = 0
    let inProgress = 0
    let needsRevision = 0
    let notStarted = 0

    for (const topic of topics) {
      if (topic.subject_id !== subject.id) continue
      if (topic.status === 'completed') completed += 1
      else if (topic.status === 'in_progress') inProgress += 1
      else if (topic.status === 'needs_revision') needsRevision += 1
      else notStarted += 1
    }

    const total = completed + inProgress + needsRevision + notStarted
    totalCompleted += completed
    totalInProgress += inProgress
    totalNeedsRevision += needsRevision
    totalNotStarted += notStarted

    return {
      subject,
      completed,
      inProgress,
      needsRevision,
      notStarted,
      total,
      completionPct: total > 0 ? Math.round((completed / total) * 100) : 0,
    }
  })

  const grandTotal = totalCompleted + totalInProgress + totalNeedsRevision + totalNotStarted
  return {
    bySubject,
    totals: {
      completed: totalCompleted,
      inProgress: totalInProgress,
      needsRevision: totalNeedsRevision,
      notStarted: totalNotStarted,
      total: grandTotal,
      completionPct: grandTotal > 0 ? Math.round((totalCompleted / grandTotal) * 100) : null,
    },
  }
}

export function computeWorkExecution(
  assignments: Assignment[],
  tasks: Task[],
  revisions: Revision[],
  nowMs: number,
  todayIso: string,
): WorkExecutionSummary {
  let assignmentsNotStarted = 0
  let assignmentsInProgress = 0
  let assignmentsSubmitted = 0
  let assignmentsCompleted = 0
  let assignmentsOverdue = 0

  for (const a of assignments) {
    if (a.status === 'not_started') assignmentsNotStarted += 1
    else if (a.status === 'in_progress') assignmentsInProgress += 1
    else if (a.status === 'submitted') assignmentsSubmitted += 1
    else assignmentsCompleted += 1

    const isDone = a.status === 'submitted' || a.status === 'completed'
    if (!isDone) {
      const dueMs = new Date(a.due_at).getTime()
      if (Number.isFinite(dueMs) && dueMs < nowMs) {
        assignmentsOverdue += 1
      }
    }
  }

  const assignmentsTotal = assignments.length
  const assignmentsDone = assignmentsSubmitted + assignmentsCompleted

  let tasksCompleted = 0
  let tasksUpcoming = 0
  let tasksOverdue = 0

  for (const t of tasks) {
    if (t.is_completed) {
      tasksCompleted += 1
    } else if (t.due_date !== null && t.due_date < todayIso) {
      // Due today stays Upcoming, not Overdue.
      tasksOverdue += 1
    } else {
      tasksUpcoming += 1
    }
  }

  let revisionsCompleted = 0
  let revisionsUpcoming = 0
  let revisionsOverdue = 0

  for (const r of revisions) {
    if (r.is_completed) {
      revisionsCompleted += 1
    } else if (r.scheduled_date < todayIso) {
      revisionsOverdue += 1
    } else {
      revisionsUpcoming += 1
    }
  }

  const totalWorkItems = assignmentsTotal + tasks.length
  const completedWorkItems = assignmentsDone + tasksCompleted
  const totalOverdueWorkItems = assignmentsOverdue + tasksOverdue

  return {
    assignmentsTotal,
    assignmentsNotStarted,
    assignmentsInProgress,
    assignmentsSubmitted,
    assignmentsCompleted,
    assignmentsDone,
    assignmentsOverdue,
    tasksTotal: tasks.length,
    tasksCompleted,
    tasksUpcoming,
    tasksOverdue,
    revisionsTotal: revisions.length,
    revisionsCompleted,
    revisionsUpcoming,
    revisionsOverdue,
    totalWorkItems,
    completedWorkItems,
    totalOverdueWorkItems,
    workCompletionPct:
      totalWorkItems > 0 ? Math.round((completedWorkItems / totalWorkItems) * 100) : null,
  }
}

function summarizeAssessmentGroup(
  key: string,
  label: string,
  items: Assessment[],
): AssessmentGroupSummary {
  let obtainedTotal = 0
  let maxTotal = 0
  let pctSum = 0
  let validPctCount = 0
  let weightedEarned = 0
  let weightedPossible = 0

  for (const a of items) {
    const obtained = Number(a.obtained_marks)
    const max = Number(a.max_marks)
    if (!Number.isFinite(obtained) || !Number.isFinite(max) || max <= 0) continue

    obtainedTotal += obtained
    maxTotal += max
    pctSum += (obtained / max) * 100
    validPctCount += 1

    const weight = a.weightage === null ? 0 : Number(a.weightage)
    if (Number.isFinite(weight) && weight > 0) {
      weightedEarned += (obtained / max) * weight
      weightedPossible += weight
    }
  }

  return {
    key,
    label,
    count: items.length,
    obtainedTotal: Number(obtainedTotal.toFixed(2)),
    maxTotal: Number(maxTotal.toFixed(2)),
    avgPct: validPctCount > 0 ? Number((pctSum / validPctCount).toFixed(1)) : 0,
    weightedEarned: weightedPossible > 0 ? Number(weightedEarned.toFixed(2)) : null,
    weightedPossible: Number(weightedPossible.toFixed(2)),
  }
}

export function computeAssessmentsBreakdown(
  subjects: Subject[],
  assessments: Assessment[],
): AssessmentsSummary {
  const overall = summarizeAssessmentGroup('all', 'All', assessments)

  const bySubject: AssessmentGroupSummary[] = []
  for (const subject of subjects) {
    const items = assessments.filter((a) => a.subject_id === subject.id)
    if (items.length === 0) continue
    bySubject.push(summarizeAssessmentGroup(subject.id, `${subject.code} · ${subject.name}`, items))
  }

  const categories = new Map<AssessmentCategory, Assessment[]>()
  for (const a of assessments) {
    const list = categories.get(a.category) ?? []
    list.push(a)
    categories.set(a.category, list)
  }

  const byCategory: AssessmentGroupSummary[] = Array.from(categories.entries()).map(
    ([category, items]) => summarizeAssessmentGroup(category, CATEGORY_LABELS[category], items),
  )

  return {
    count: assessments.length,
    averagePct: overall.count > 0 && overall.maxTotal > 0 ? overall.avgPct : null,
    weightedEarned: overall.weightedEarned,
    weightedPossible: overall.weightedPossible,
    bySubject,
    byCategory,
  }
}
