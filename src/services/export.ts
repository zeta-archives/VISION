import { supabase } from '../lib/supabase'
import type {
  Assessment,
  Assignment,
  Lecture,
  Revision,
  Semester,
  ServiceResult,
  Subject,
  SyllabusTopic,
  Task,
} from '../types/academic'
import { calculateSubjectAttendance, calculateAttendanceStats } from '../utils/attendance'
import { computeAssessmentsBreakdown, computeSyllabusBreakdown } from '../utils/analytics'
import { formatLocalDateDisplay, getTodayLocalISO } from '../utils/lectureGenerator'

export type BackupPayload = {
  app: 'VISION'
  schema_version: 1
  exported_at: string
  active_semester_id: string | null
  data: {
    profile: Record<string, unknown> | null
    semesters: Record<string, unknown>[]
    subjects: Record<string, unknown>[]
    timetable_entries: Record<string, unknown>[]
    holidays: Record<string, unknown>[]
    lectures: Record<string, unknown>[]
    syllabus_units: Record<string, unknown>[]
    syllabus_topics: Record<string, unknown>[]
    revisions: Record<string, unknown>[]
    assignments: Record<string, unknown>[]
    tasks: Record<string, unknown>[]
    assessments: Record<string, unknown>[]
    calendar_events: Record<string, unknown>[]
  }
}

function formatDbError(table: string, code: string | undefined, message: string): string {
  return code ? `${table}: [${code}] ${message}` : `${table}: ${message}`
}

async function fetchOwnedTable(
  table: string,
  userId: string,
): Promise<ServiceResult<Record<string, unknown>[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  const { data, error } = await supabase.from(table).select('*').eq('user_id', userId)
  if (error) return { data: null, error: formatDbError(table, error.code, error.message) }
  return { data: (data ?? []) as Record<string, unknown>[], error: null }
}

/**
 * Exports all 13 user-owned tables via the authenticated anon Supabase client
 * (strictly protected by RLS). Aborts if any query fails so backups are never
 * silently incomplete.
 */
export async function exportAccountBackupJson(
  userId: string,
  activeSemesterId: string | null,
): Promise<ServiceResult<{ filename: string; rowCount: number }>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const [
    profileRes,
    semestersRes,
    subjectsRes,
    timetableRes,
    holidaysRes,
    lecturesRes,
    unitsRes,
    topicsRes,
    revisionsRes,
    assignmentsRes,
    tasksRes,
    assessmentsRes,
    eventsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    fetchOwnedTable('semesters', userId),
    fetchOwnedTable('subjects', userId),
    fetchOwnedTable('timetable_entries', userId),
    fetchOwnedTable('holidays', userId),
    fetchOwnedTable('lectures', userId),
    fetchOwnedTable('syllabus_units', userId),
    fetchOwnedTable('syllabus_topics', userId),
    fetchOwnedTable('revisions', userId),
    fetchOwnedTable('assignments', userId),
    fetchOwnedTable('tasks', userId),
    fetchOwnedTable('assessments', userId),
    fetchOwnedTable('calendar_events', userId),
  ])

  if (profileRes.error) {
    return {
      data: null,
      error: formatDbError('profiles', profileRes.error.code, profileRes.error.message),
    }
  }

  const firstError =
    semestersRes.error ??
    subjectsRes.error ??
    timetableRes.error ??
    holidaysRes.error ??
    lecturesRes.error ??
    unitsRes.error ??
    topicsRes.error ??
    revisionsRes.error ??
    assignmentsRes.error ??
    tasksRes.error ??
    assessmentsRes.error ??
    eventsRes.error

  if (firstError) {
    return { data: null, error: firstError }
  }

  const payload: BackupPayload = {
    app: 'VISION',
    schema_version: 1,
    exported_at: new Date().toISOString(),
    active_semester_id: activeSemesterId,
    data: {
      profile: (profileRes.data as Record<string, unknown> | null) ?? null,
      semesters: semestersRes.data ?? [],
      subjects: subjectsRes.data ?? [],
      timetable_entries: timetableRes.data ?? [],
      holidays: holidaysRes.data ?? [],
      lectures: lecturesRes.data ?? [],
      syllabus_units: unitsRes.data ?? [],
      syllabus_topics: topicsRes.data ?? [],
      revisions: revisionsRes.data ?? [],
      assignments: assignmentsRes.data ?? [],
      tasks: tasksRes.data ?? [],
      assessments: assessmentsRes.data ?? [],
      calendar_events: eventsRes.data ?? [],
    },
  }

  const rowCount =
    (payload.data.profile ? 1 : 0) +
    payload.data.semesters.length +
    payload.data.subjects.length +
    payload.data.timetable_entries.length +
    payload.data.holidays.length +
    payload.data.lectures.length +
    payload.data.syllabus_units.length +
    payload.data.syllabus_topics.length +
    payload.data.revisions.length +
    payload.data.assignments.length +
    payload.data.tasks.length +
    payload.data.assessments.length +
    payload.data.calendar_events.length

  const filename = `vision-backup-${getTodayLocalISO()}.json`
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)

  return { data: { filename, rowCount }, error: null }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Generates a clean, escaped, print-ready Semester Summary Report (Save as PDF via browser print).
 * Zero external PDF libraries required.
 */
export function openPrintableSemesterReport(params: {
  userName: string
  userEmail: string
  defaultTarget: number
  semester: Semester
  subjects: Subject[]
  lectures: Lecture[]
  topics: SyllabusTopic[]
  assignments: Assignment[]
  tasks: Task[]
  revisions: Revision[]
  assessments: Assessment[]
}): ServiceResult<null> {
  const {
    userName,
    userEmail,
    defaultTarget,
    semester,
    subjects,
    lectures,
    topics,
    assignments,
    tasks,
    revisions,
    assessments,
  } = params

  const overallAtt = calculateAttendanceStats(lectures, defaultTarget)
  const syllabus = computeSyllabusBreakdown(subjects, topics)
  const marks = computeAssessmentsBreakdown(subjects, assessments)
  const assignmentsDone = assignments.filter(
    (a) => a.status === 'submitted' || a.status === 'completed',
  ).length
  const tasksDone = tasks.filter((t) => t.is_completed).length
  const revisionsDone = revisions.filter((r) => r.is_completed).length
  const subjectsById = new Map(subjects.map((s) => [s.id, s]))

  const subjectRows = subjects
    .map((sub) => {
      const att = calculateSubjectAttendance(sub, lectures, defaultTarget)
      const syl = syllabus.bySubject.find((s) => s.subject.id === sub.id)
      const attDisplay = att.held > 0 ? `${att.currentPct.toFixed(1)}%` : '—'
      const sylDisplay = syl && syl.total > 0 ? `${syl.completionPct}% (${syl.completed}/${syl.total})` : 'No topics'
      return `
        <tr>
          <td>${escapeHtml(sub.code)}</td>
          <td>${escapeHtml(sub.name)}</td>
          <td class="num">${Number(sub.credits)}</td>
          <td class="num">${att.attended}/${att.held}</td>
          <td class="num">${attDisplay} (target ${att.targetPct}%)</td>
          <td class="num">${escapeHtml(sylDisplay)}</td>
        </tr>`
    })
    .join('')

  const assessmentRows = assessments
    .map((a) => {
      const sub = subjectsById.get(a.subject_id)
      const max = Number(a.max_marks)
      const obt = Number(a.obtained_marks)
      const pct = max > 0 ? `${((obt / max) * 100).toFixed(1)}%` : '—'
      return `
        <tr>
          <td>${escapeHtml(sub?.code ?? '—')}</td>
          <td>${escapeHtml(a.title)}</td>
          <td>${escapeHtml(a.category.replace('_', ' '))}</td>
          <td>${a.assessment_date ? escapeHtml(formatLocalDateDisplay(a.assessment_date)) : '—'}</td>
          <td class="num">${a.weightage !== null ? `${Number(a.weightage)}%` : '—'}</td>
          <td class="num">${obt}/${max} (${pct})</td>
        </tr>`
    })
    .join('')

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>VISION Report — ${escapeHtml(semester.name)}</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, sans-serif; color: #1a1b1f; margin: 32px; line-height: 1.45; }
    h1 { font-size: 24px; margin: 0 0 4px; }
    h2 { font-size: 16px; margin: 24px 0 8px; border-bottom: 1px solid #d4d8dc; padding-bottom: 4px; }
    .meta { color: #555; font-size: 13px; margin-bottom: 20px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
    .kpi { border: 1px solid #d4d8dc; border-radius: 8px; padding: 10px 12px; }
    .kpi-label { font-size: 11px; color: #555; text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi-value { font-size: 20px; font-weight: 700; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th, td { border-bottom: 1px solid #e3e6ea; padding: 7px 8px; text-align: left; }
    th { background: #f4f5f7; font-size: 11px; text-transform: uppercase; color: #444; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .empty { color: #666; font-size: 13px; padding: 8px 0; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <h1>VISION — Semester Summary Report</h1>
  <div class="meta">
    <strong>${escapeHtml(semester.name)}</strong> (${escapeHtml(semester.start_date)} to ${escapeHtml(semester.end_date)})<br/>
    ${escapeHtml(userName)} · ${escapeHtml(userEmail)} · Generated ${escapeHtml(formatLocalDateDisplay(getTodayLocalISO()))}
  </div>

  <div class="kpis">
    <div class="kpi">
      <div class="kpi-label">Overall Attendance</div>
      <div class="kpi-value">${overallAtt.held > 0 ? `${overallAtt.currentPct.toFixed(1)}%` : '—'}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Syllabus Progress</div>
      <div class="kpi-value">${syllabus.totals.completionPct !== null ? `${syllabus.totals.completionPct}%` : '—'}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Assignments / Tasks</div>
      <div class="kpi-value">${assignmentsDone + tasksDone}/${assignments.length + tasks.length}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Assessments Avg</div>
      <div class="kpi-value">${marks.averagePct !== null ? `${marks.averagePct}%` : '—'}</div>
    </div>
  </div>

  <h2>Subjects, Attendance &amp; Syllabus</h2>
  ${
    subjects.length === 0
      ? '<p class="empty">No subjects added to this semester.</p>'
      : `<table>
          <thead><tr><th>Code</th><th>Subject</th><th class="num">Credits</th><th class="num">Attended/Held</th><th class="num">Attendance</th><th class="num">Syllabus</th></tr></thead>
          <tbody>${subjectRows}</tbody>
        </table>`
  }

  <h2>Work &amp; Revisions Summary</h2>
  <table>
    <thead><tr><th>Module</th><th class="num">Completed</th><th class="num">Total</th></tr></thead>
    <tbody>
      <tr><td>Assignments (submitted + completed)</td><td class="num">${assignmentsDone}</td><td class="num">${assignments.length}</td></tr>
      <tr><td>General Tasks</td><td class="num">${tasksDone}</td><td class="num">${tasks.length}</td></tr>
      <tr><td>Scheduled Revisions</td><td class="num">${revisionsDone}</td><td class="num">${revisions.length}</td></tr>
    </tbody>
  </table>

  <h2>Assessments &amp; Marks</h2>
  ${
    assessments.length === 0
      ? '<p class="empty">No assessments recorded yet.</p>'
      : `<table>
          <thead><tr><th>Subject</th><th>Title</th><th>Category</th><th>Date</th><th class="num">Weight</th><th class="num">Marks</th></tr></thead>
          <tbody>${assessmentRows}</tbody>
        </table>
        ${
          marks.weightedPossible > 0
            ? `<p class="meta" style="margin-top:8px;">Weighted score across configured entries: <strong>${marks.weightedEarned} / ${marks.weightedPossible}%</strong> (partial weightage is not a final grade).</p>`
            : ''
        }`
  }
</body>
</html>`

  // Render via a hidden iframe and trigger print so popup blockers cannot stop it.
  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  iframe.setAttribute('aria-hidden', 'true')
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe)
    return { data: null, error: 'Could not open print preview in this browser.' }
  }

  doc.open()
  doc.write(html)
  doc.close()

  setTimeout(() => {
    iframe.contentWindow?.focus()
    iframe.contentWindow?.print()
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
    }, 1000)
  }, 150)

  return { data: null, error: null }
}
