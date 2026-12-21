import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExtraLectureModal } from '../components/home/ExtraLectureModal'
import { QuickMarkModal } from '../components/home/QuickMarkModal'
import { PageHeader } from '../components/layout/PageHeader'
import {
  Badge,
  Button,
  GlassCard,
  GlassRow,
  Icon,
  MetricCard,
  ProgressBar,
  type BadgeTone,
  type ProgressTone,
} from '../components/ui'
import { useAcademic } from '../contexts/AcademicContext'
import { useAuth } from '../contexts/AuthContext'
import { useAcademicsData } from '../hooks/useAcademicsData'
import { useTasksData } from '../hooks/useTasksData'
import { formatLocalDateTimeDisplay } from '../services/assignments'
import { getSafeExternalHref } from '../services/syllabus'
import { normalizeTimeToHHMM } from '../services/timetable'
import type { LectureStatus, PriorityLevel } from '../types/academic'
import { calculateAttendanceStats, calculateSubjectAttendance } from '../utils/attendance'
import {
  formatLocalDateDisplay,
  getTodayLocalISO,
  parseLocalDate,
} from '../utils/lectureGenerator'

const STATUS_BADGE: Record<LectureStatus, { label: string; tone: BadgeTone; icon: string }> = {
  present: { label: 'Present', tone: 'primary', icon: 'check_circle' },
  absent: { label: 'Absent', tone: 'error', icon: 'cancel' },
  cancelled: { label: 'Cancelled', tone: 'neutral', icon: 'event_busy' },
  pending: { label: 'Pending', tone: 'secondary', icon: 'schedule' },
}

const PRIORITY_TONE: Record<PriorityLevel, BadgeTone> = {
  low: 'neutral',
  medium: 'tertiary',
  high: 'secondary',
}

/** DST-safe calendar-day difference (targetIso - baseIso) using Date.UTC on parsed Y-M-D parts. */
function diffCalendarDaysUTC(baseIso: string, targetIso: string): number | null {
  const base = parseLocalDate(baseIso)
  const target = parseLocalDate(targetIso)
  if (!base || !target) return null
  const baseUtc = Date.UTC(base.getFullYear(), base.getMonth(), base.getDate())
  const targetUtc = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate())
  return Math.round((targetUtc - baseUtc) / 86400000)
}

type DeadlineCardItem = {
  key: string
  id: string
  kind: 'assignment' | 'task'
  subjectId: string | null
  title: string
  priority: PriorityLevel
  isOverdue: boolean
  displayDue: string
  statusLabel: string
  sortKey: number | null
  referenceUrl: string | null
}

export function HomePage() {
  const { profile } = useAuth()
  const {
    activeSemester,
    subjects,
    timetableEntries,
    holidays,
    lectures,
    loadingSemesters,
    loadingLectures,
    sectionErrors: academicErrors,
    generateMissingLectures,
    createExtraLecture,
    updateLectureStatus,
  } = useAcademic()

  const {
    topics,
    revisions,
    loadingSemesterExtras,
    sectionErrors: academicsErrors,
    toggleRevisionCompleted,
  } = useAcademicsData()

  const {
    assignments,
    tasks,
    loading: loadingTasks,
    sectionErrors: tasksErrors,
    updateAssignmentStatus,
    toggleTaskCompleted,
  } = useTasksData()

  const [extraModalOpen, setExtraModalOpen] = useState(false)
  const [quickMarkOpen, setQuickMarkOpen] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [busyLectureId, setBusyLectureId] = useState<string | null>(null)
  const [busyDeadlineKey, setBusyDeadlineKey] = useState<string | null>(null)
  const [busyRevisionId, setBusyRevisionId] = useState<string | null>(null)

  const [timetableFeedback, setTimetableFeedback] = useState<{
    tone: 'primary' | 'error'
    text: string
  } | null>(null)
  const [deadlinesError, setDeadlinesError] = useState<string | null>(null)
  const [revisionsError, setRevisionsError] = useState<string | null>(null)

  // Compute current local date/time inside component (never at module level).
  const nowMs = Date.now()
  const todayIso = getTodayLocalISO()
  const todayDisplay = formatLocalDateDisplay(todayIso)
  const defaultTarget = Number(profile?.default_attendance_target ?? 75)

  const subjectsById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects])

  // Today's holiday, weekday, timetable match & lecture sorting
  const todayHoliday = useMemo(
    () => holidays.find((h) => h.holiday_date === todayIso) ?? null,
    [holidays, todayIso],
  )

  const todayLectures = useMemo(() => {
    return lectures
      .filter((lec) => lec.lecture_date === todayIso)
      .sort((a, b) => {
        const at = a.start_time ? normalizeTimeToHHMM(a.start_time) : '99:99'
        const bt = b.start_time ? normalizeTimeToHHMM(b.start_time) : '99:99'
        return at.localeCompare(bt)
      })
  }, [lectures, todayIso])

  const todayActiveLectureCount = todayLectures.filter((l) => l.status !== 'cancelled').length
  const todayCancelledCount = todayLectures.filter((l) => l.status === 'cancelled').length

  const needsSyncToday = useMemo(() => {
    if (!activeSemester) return false
    if (todayIso < activeSemester.start_date || todayIso > activeSemester.end_date) return false
    if (todayHoliday) return false
    const localToday = parseLocalDate(todayIso)
    if (!localToday) return false
    const weekday = localToday.getDay() // 0=Sun, 1=Mon..5=Fri, 6=Sat
    if (weekday < 1 || weekday > 5) return false
    const hasRulesToday = timetableEntries.some((entry) => entry.day_of_week === weekday)
    if (!hasRulesToday) return false
    const hasScheduledToday = todayLectures.some((lec) => !lec.is_extra)
    return !hasScheduledToday
  }, [activeSemester, todayIso, todayHoliday, timetableEntries, todayLectures])

  // Semester countdown (DST-safe UTC calendar days)
  const semesterStatusText = useMemo(() => {
    if (!activeSemester) return 'No active semester'
    const toStart = diffCalendarDaysUTC(todayIso, activeSemester.start_date)
    const toEnd = diffCalendarDaysUTC(todayIso, activeSemester.end_date)
    if (toStart !== null && toStart > 0) {
      return `Starts in ${toStart}d · ${activeSemester.name}`
    }
    if (toEnd !== null && toEnd < 0) {
      return `Ended · ${activeSemester.name}`
    }
    if (toEnd === 0) {
      return `Last day · ${activeSemester.name}`
    }
    return `${toEnd ?? 0}d left in ${activeSemester.name}`
  }, [activeSemester, todayIso])

  // Next Exam metric (earliest exam date >= todayIso)
  const nextExamMetric = useMemo(() => {
    if (!activeSemester) {
      return { value: 'Not set', supporting: 'Configure exam dates in Settings' }
    }
    const candidates: { label: string; iso: string }[] = []
    if (activeSemester.mid_sem_start) {
      candidates.push({ label: 'Mid-Sem', iso: activeSemester.mid_sem_start })
    }
    if (activeSemester.end_sem_start) {
      candidates.push({ label: 'End-Sem', iso: activeSemester.end_sem_start })
    }
    if (candidates.length === 0) {
      return { value: 'Not set', supporting: 'Add exam dates in Settings' }
    }

    candidates.sort((a, b) => a.iso.localeCompare(b.iso))
    const upcoming = candidates.find((c) => c.iso >= todayIso)
    if (!upcoming) {
      return { value: 'Completed', supporting: 'All configured exams have passed' }
    }
    const diff = diffCalendarDaysUTC(todayIso, upcoming.iso)
    if (diff === 0) {
      return {
        value: 'Today',
        supporting: `${upcoming.label} · ${formatLocalDateDisplay(upcoming.iso)}`,
      }
    }
    return {
      value: `${diff ?? 0}d`,
      supporting: `${upcoming.label} · ${formatLocalDateDisplay(upcoming.iso)}`,
    }
  }, [activeSemester, todayIso])

  // Attendance metrics
  const overallStats = useMemo(
    () => calculateAttendanceStats(lectures, defaultTarget),
    [lectures, defaultTarget],
  )

  const subjectCards = useMemo(() => {
    return subjects.map((subject) => {
      const stats = calculateSubjectAttendance(subject, lectures, defaultTarget)
      const subjectTopics = topics.filter((t) => t.subject_id === subject.id)
      const completedTopics = subjectTopics.filter((t) => t.status === 'completed').length
      const syllabusPct =
        subjectTopics.length > 0 ? Math.round((completedTopics / subjectTopics.length) * 100) : 0
      return {
        subject,
        stats,
        topicCount: subjectTopics.length,
        completedTopics,
        syllabusPct,
      }
    })
  }, [subjects, lectures, topics, defaultTarget])

  const subjectsNeedingAttention = subjectCards.filter(
    (card) => card.stats.held > 0 && card.stats.health !== 'safe',
  )

  // Deadlines (matching Phase 7 exact rules)
  const activeDeadlines = useMemo<DeadlineCardItem[]>(() => {
    const aItems: DeadlineCardItem[] = assignments
      .filter((a) => a.status === 'not_started' || a.status === 'in_progress')
      .map((a) => {
        const dueMs = new Date(a.due_at).getTime()
        const valid = Number.isFinite(dueMs)
        return {
          key: `assignment:${a.id}`,
          id: a.id,
          kind: 'assignment',
          subjectId: a.subject_id,
          title: a.title,
          priority: a.priority,
          isOverdue: valid && dueMs < nowMs,
          displayDue: formatLocalDateTimeDisplay(a.due_at),
          statusLabel: a.status.replace('_', ' '),
          sortKey: valid ? dueMs : null,
          referenceUrl: a.reference_url,
        }
      })

    const tItems: DeadlineCardItem[] = tasks
      .filter((t) => !t.is_completed)
      .map((t) => {
        const localDate = t.due_date ? parseLocalDate(t.due_date) : null
        return {
          key: `task:${t.id}`,
          id: t.id,
          kind: 'task',
          subjectId: t.subject_id,
          title: t.title,
          priority: t.priority,
          // Due today stays Upcoming, not Overdue.
          isOverdue: t.due_date !== null && t.due_date < todayIso,
          displayDue: t.due_date ? formatLocalDateDisplay(t.due_date) : 'No due date',
          statusLabel: 'Pending',
          sortKey: localDate ? localDate.getTime() : null,
          referenceUrl: null,
        }
      })

    return [...aItems, ...tItems].sort((a, b) => {
      if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1
      if (a.sortKey === null && b.sortKey === null) return 0
      if (a.sortKey === null) return 1
      if (b.sortKey === null) return -1
      return a.sortKey - b.sortKey
    })
  }, [assignments, tasks, nowMs, todayIso])

  const overdueCount = activeDeadlines.filter((d) => d.isOverdue).length
  const highPriorityCount = activeDeadlines.filter((d) => d.priority === 'high').length
  const topDeadlines = activeDeadlines.slice(0, 6)

  // Scheduled incomplete revisions
  const pendingRevisions = useMemo(() => {
    return revisions
      .filter((rev) => !rev.is_completed)
      .sort((a, b) => {
        const byDate = a.scheduled_date.localeCompare(b.scheduled_date)
        if (byDate !== 0) return byDate
        return (a.scheduled_time ?? '99:99').localeCompare(b.scheduled_time ?? '99:99')
      })
      .slice(0, 6)
  }, [revisions])

  const topicsById = useMemo(() => new Map(topics.map((t) => [t.id, t])), [topics])

  // Handlers
  const handleSyncLectures = async () => {
    setTimetableFeedback(null)
    setSyncing(true)
    const result = await generateMissingLectures()
    setSyncing(false)
    if (result.error || !result.data) {
      setTimetableFeedback({
        tone: 'error',
        text: result.error ?? 'Could not sync lectures.',
      })
      return
    }
    setTimetableFeedback({
      tone: 'primary',
      text:
        result.data.insertedCount > 0
          ? `Synced ${result.data.insertedCount} new ${result.data.insertedCount === 1 ? 'lecture' : 'lectures'}.`
          : 'All scheduled lectures are already synced.',
    })
  }

  const handleLectureStatus = async (lectureId: string, status: LectureStatus) => {
    setTimetableFeedback(null)
    setBusyLectureId(lectureId)
    const result = await updateLectureStatus(lectureId, status)
    setBusyLectureId(null)
    if (result.error) {
      setTimetableFeedback({
        tone: 'error',
        text: `Could not update attendance: ${result.error}`,
      })
    }
  }

  const handleCompleteDeadline = async (item: DeadlineCardItem) => {
    setDeadlinesError(null)
    setBusyDeadlineKey(item.key)
    const result =
      item.kind === 'assignment'
        ? await updateAssignmentStatus(item.id, 'completed')
        : await toggleTaskCompleted(item.id, true)
    setBusyDeadlineKey(null)
    if (result.error) {
      setDeadlinesError(`Could not complete "${item.title}": ${result.error}`)
    }
  }

  const handleCompleteRevision = async (revisionId: string) => {
    setRevisionsError(null)
    setBusyRevisionId(revisionId)
    const result = await toggleRevisionCompleted(revisionId, true)
    setBusyRevisionId(null)
    if (result.error) {
      setRevisionsError(`Could not mark revision done: ${result.error}`)
    }
  }

  const canAddExtra = Boolean(activeSemester) && subjects.length > 0

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Semester Overview"
        subtitle={
          activeSemester
            ? `${todayDisplay} · ${todayActiveLectureCount} ${todayActiveLectureCount === 1 ? 'lecture' : 'lectures'} today${todayCancelledCount > 0 ? ` (${todayCancelledCount} cancelled)` : ''} · ${semesterStatusText}`
            : `${todayDisplay} · Set up your first semester in Settings`
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon="add_circle"
              disabled={!canAddExtra}
              onClick={() => setExtraModalOpen(true)}
            >
              Extra Lecture
            </Button>
            <Button
              variant="primary"
              icon="bolt"
              disabled={!activeSemester}
              onClick={() => setQuickMarkOpen(true)}
            >
              Quick Mark
            </Button>
          </>
        }
      />

      {loadingSemesters ? (
        <GlassCard>
          <p className="text-[13px] text-[var(--vision-text-muted)]">Loading your workspace...</p>
        </GlassCard>
      ) : !activeSemester ? (
        <GlassCard className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
              Welcome to VISION
            </h2>
            <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
              Create and activate your first semester in Settings to unlock your live timetable, attendance tracking, syllabus, deadlines, and revisions.
            </p>
          </div>
          <Link to="/settings">
            <Button variant="primary" icon="settings">
              Set up Semester
            </Button>
          </Link>
        </GlassCard>
      ) : (
        <>
          {/* 4-card metric strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Overall Attendance"
              icon="fact_check"
              value={overallStats.held === 0 ? '—' : `${overallStats.currentPct.toFixed(1)}%`}
              supporting={
                overallStats.held === 0
                  ? `No held lectures yet · Target ${defaultTarget}%`
                  : `${overallStats.attended}/${overallStats.held} lectures · Target ${defaultTarget}%`
              }
              accent={
                overallStats.held === 0
                  ? 'neutral'
                  : overallStats.health === 'below'
                    ? 'error'
                    : overallStats.health === 'at_risk'
                      ? 'secondary'
                      : 'primary'
              }
            />
            <MetricCard
              label="Needing Attention"
              icon="warning"
              value={`${subjectsNeedingAttention.length}`}
              supporting={
                subjects.length === 0
                  ? 'No subjects added yet'
                  : subjectsNeedingAttention.length > 0
                    ? subjectsNeedingAttention.map((c) => c.subject.code).join(', ')
                    : 'All marked subjects safely above target'
              }
              accent={subjectsNeedingAttention.length > 0 ? 'secondary' : 'primary'}
            />
            <MetricCard
              label="Upcoming Deadlines"
              icon="assignment_late"
              value={`${activeDeadlines.length}`}
              supporting={`${overdueCount} overdue · ${highPriorityCount} high priority`}
              accent={overdueCount > 0 ? 'error' : activeDeadlines.length > 0 ? 'secondary' : 'primary'}
            />
            <MetricCard
              label="Next Exam"
              icon="event"
              value={nextExamMetric.value}
              supporting={nextExamMetric.supporting}
              accent="tertiary"
            />
          </div>

          {/* 12-column 7/5 bento grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left 7 columns */}
            <div className="flex flex-col gap-6 lg:col-span-7">
              {/* Today's Timetable */}
              <GlassCard>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                      Today&apos;s Timetable
                    </h2>
                    <p className="text-[12px] text-[var(--vision-text-muted)]">
                      {todayDisplay}
                    </p>
                  </div>
                  <Link
                    to="/attendance"
                    className="vision-focus-ring rounded-full text-[12px] font-semibold text-[var(--vision-primary)] hover:underline"
                  >
                    Full log
                  </Link>
                </div>

                {(academicErrors.lectures || timetableFeedback) && (
                  <div
                    role={
                      academicErrors.lectures || timetableFeedback?.tone === 'error'
                        ? 'alert'
                        : 'status'
                    }
                    className={`vision-glass-row mb-3 px-3.5 py-2.5 text-[13px] ${
                      academicErrors.lectures || timetableFeedback?.tone === 'error'
                        ? 'border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] text-[var(--vision-error)]'
                        : 'border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)] text-[var(--vision-text)]'
                    }`}
                  >
                    {academicErrors.lectures ?? timetableFeedback?.text}
                  </div>
                )}

                {loadingLectures ? (
                  <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
                    Loading today&apos;s classes...
                  </GlassRow>
                ) : todayHoliday && todayLectures.length === 0 ? (
                  <GlassRow className="flex items-center gap-2.5 text-[13px] text-[var(--vision-text-secondary)]">
                    <Icon name="beach_access" size={18} className="text-[var(--vision-tertiary)]" />
                    <span>
                      Holiday today: <strong>{todayHoliday.title}</strong>. No regular lectures scheduled.
                    </span>
                  </GlassRow>
                ) : needsSyncToday && todayLectures.length === 0 ? (
                  <GlassRow className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-[13px] text-[var(--vision-text-secondary)]">
                      Today matches your weekly timetable, but scheduled lectures haven&apos;t been generated yet.
                    </span>
                    <Button
                      variant="primary"
                      size="sm"
                      icon="sync"
                      disabled={syncing}
                      onClick={handleSyncLectures}
                    >
                      {syncing ? 'Syncing...' : 'Sync lectures'}
                    </Button>
                  </GlassRow>
                ) : todayLectures.length === 0 ? (
                  <GlassRow className="flex flex-col items-start gap-2 text-[13px] text-[var(--vision-text-muted)] sm:flex-row sm:items-center sm:justify-between">
                    <span>No lectures scheduled for today.</span>
                    {subjects.length > 0 && (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon="add_circle"
                        onClick={() => setExtraModalOpen(true)}
                      >
                        Add extra lecture
                      </Button>
                    )}
                  </GlassRow>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {needsSyncToday && (
                      <GlassRow className="flex flex-wrap items-center justify-between gap-2 border-[var(--vision-secondary-border)] bg-[var(--vision-secondary-soft)] text-[12px]">
                        <span>Scheduled timetable classes for today are not synced yet.</span>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon="sync"
                          disabled={syncing}
                          onClick={handleSyncLectures}
                        >
                          {syncing ? 'Syncing...' : 'Sync lectures'}
                        </Button>
                      </GlassRow>
                    )}

                    {todayLectures.map((lecture) => {
                      const subject = subjectsById.get(lecture.subject_id)
                      const meta = STATUS_BADGE[lecture.status]
                      const busy = busyLectureId === lecture.id
                      const startLabel = lecture.start_time
                        ? normalizeTimeToHHMM(lecture.start_time)
                        : '—'
                      const endLabel = lecture.end_time
                        ? normalizeTimeToHHMM(lecture.end_time)
                        : null

                      return (
                        <GlassRow
                          key={lecture.id}
                          interactive
                          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <div className="vision-tabular shrink-0 rounded-[10px] border border-[var(--vision-glass-border-subtle)] bg-[var(--vision-surface-lowest)]/40 px-2.5 py-1.5 text-center text-[11px] font-semibold text-[var(--vision-text-secondary)]">
                              <div>{startLabel}</div>
                              {endLabel && (
                                <div className="text-[var(--vision-text-muted)]">{endLabel}</div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: subject?.color ?? 'var(--vision-primary)',
                                  }}
                                  aria-hidden="true"
                                />
                                <span className="vision-tabular text-[12px] font-semibold text-[var(--vision-text-muted)]">
                                  {subject?.code ?? 'SUBJ'}
                                </span>
                                {lecture.is_extra && <Badge tone="tertiary">Extra</Badge>}
                                <Badge tone={meta.tone} icon={meta.icon}>
                                  {meta.label}
                                </Badge>
                              </div>
                              <div className="mt-0.5 text-[14px] font-semibold leading-snug text-[var(--vision-text)] break-words">
                                {subject?.name ?? 'Unknown subject'}
                              </div>
                              {(subject?.room || subject?.faculty) && (
                                <div className="text-[12px] text-[var(--vision-text-muted)]">
                                  {[subject.room, subject.faculty].filter(Boolean).join(' · ')}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            <Button
                              size="sm"
                              variant={lecture.status === 'present' ? 'primary' : 'secondary'}
                              disabled={busy}
                              onClick={() => handleLectureStatus(lecture.id, 'present')}
                              aria-label={`Mark ${subject?.code ?? 'lecture'} present`}
                            >
                              Present
                            </Button>
                            <Button
                              size="sm"
                              variant={lecture.status === 'absent' ? 'destructive' : 'secondary'}
                              disabled={busy}
                              onClick={() => handleLectureStatus(lecture.id, 'absent')}
                              aria-label={`Mark ${subject?.code ?? 'lecture'} absent`}
                            >
                              Absent
                            </Button>
                            <Button
                              size="sm"
                              variant={lecture.status === 'cancelled' ? 'secondary' : 'quiet'}
                              disabled={busy}
                              onClick={() => handleLectureStatus(lecture.id, 'cancelled')}
                              aria-label={`Cancel ${subject?.code ?? 'lecture'}`}
                            >
                              Cancel
                            </Button>
                            {lecture.status !== 'pending' && (
                              <Button
                                size="sm"
                                variant="quiet"
                                disabled={busy}
                                onClick={() => handleLectureStatus(lecture.id, 'pending')}
                                aria-label={`Reset ${subject?.code ?? 'lecture'} to pending`}
                              >
                                Reset
                              </Button>
                            )}
                          </div>
                        </GlassRow>
                      )
                    })}
                  </div>
                )}
              </GlassCard>

              {/* Subjects & Syllabus */}
              <GlassCard>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                      Subjects &amp; Syllabus
                    </h2>
                    <p className="text-[12px] text-[var(--vision-text-muted)]">
                      Target markers shown per subject ({defaultTarget}% default).
                    </p>
                  </div>
                  <Link
                    to="/academics"
                    className="vision-focus-ring rounded-full text-[12px] font-semibold text-[var(--vision-primary)] hover:underline"
                  >
                    Academics
                  </Link>
                </div>

                {(academicErrors.subjects || academicsErrors.topics) && (
                  <div
                    role="alert"
                    className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
                  >
                    {academicErrors.subjects ?? academicsErrors.topics}
                  </div>
                )}

                {subjects.length === 0 ? (
                  <GlassRow className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-[13px] text-[var(--vision-text-muted)]">
                      No subjects added to {activeSemester.name} yet.
                    </span>
                    <Link to="/settings">
                      <Button variant="secondary" size="sm" icon="add">
                        Add subjects
                      </Button>
                    </Link>
                  </GlassRow>
                ) : (
                  <div className="flex flex-col gap-3">
                    {subjectCards.map(({ subject, stats, topicCount, completedTopics, syllabusPct }) => {
                      const tone: ProgressTone =
                        stats.held === 0
                          ? 'tertiary'
                          : stats.health === 'safe'
                            ? 'primary'
                            : stats.health === 'at_risk'
                              ? 'secondary'
                              : 'error'
                      const badgeTone: BadgeTone = stats.held === 0 ? 'neutral' : tone
                      const badgeLabel =
                        stats.held === 0
                          ? 'No data'
                          : stats.health === 'safe'
                            ? 'Safe'
                            : stats.health === 'at_risk'
                              ? 'At risk'
                              : `Below ${stats.targetPct}%`

                      return (
                        <GlassRow key={subject.id} className="flex flex-col gap-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: subject.color }}
                                  aria-hidden="true"
                                />
                                <span className="text-[14px] font-semibold leading-snug text-[var(--vision-text)] break-words">
                                  {subject.name}
                                </span>
                              </div>
                              <div className="vision-tabular mt-0.5 text-[11px] text-[var(--vision-text-muted)]">
                                {subject.code} · {stats.attended}/{stats.held} held ·{' '}
                                {topicCount === 0
                                  ? 'Syllabus: No topics'
                                  : `Syllabus ${syllabusPct}% (${completedTopics}/${topicCount})`}
                              </div>
                            </div>
                            <Badge tone={badgeTone} mono>
                              {stats.held === 0 ? '—' : `${stats.currentPct.toFixed(1)}%`} · {badgeLabel}
                            </Badge>
                          </div>

                          <ProgressBar
                            value={stats.held === 0 ? 0 : stats.currentPct}
                            target={stats.targetPct}
                            tone={tone}
                            label={`${subject.name} attendance ${stats.currentPct}%`}
                          />

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--vision-text-muted)]">
                            <span>
                              {stats.held === 0
                                ? 'Mark lectures to see safe-absence guidance.'
                                : stats.recoveryCount === null
                                  ? `Target ${stats.targetPct}% cannot be reached after an absence.`
                                  : stats.recoveryCount > 0
                                    ? `Attend next ${stats.recoveryCount} ${stats.recoveryCount === 1 ? 'lecture' : 'lectures'} to reach ${stats.targetPct}%.`
                                    : stats.targetPct === 0
                                      ? 'No minimum attendance target set (0%).'
                                      : stats.safeBunks > 0
                                        ? `Can safely miss ${stats.safeBunks} more ${stats.safeBunks === 1 ? 'lecture' : 'lectures'}.`
                                        : `No safe absences left above ${stats.targetPct}%.`}
                            </span>
                            <span className="vision-tabular text-[11px]">
                              {stats.pending} pending left
                            </span>
                          </div>
                        </GlassRow>
                      )
                    })}
                  </div>
                )}
              </GlassCard>
            </div>

            {/* Right 5 columns */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              {/* Upcoming Deadlines */}
              <GlassCard>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                    Upcoming Deadlines
                  </h2>
                  <Link
                    to="/tasks"
                    className="vision-focus-ring rounded-full text-[12px] font-semibold text-[var(--vision-primary)] hover:underline"
                  >
                    All tasks
                  </Link>
                </div>

                {(deadlinesError || tasksErrors.assignments || tasksErrors.tasks) && (
                  <div
                    role="alert"
                    className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[12px] text-[var(--vision-error)]"
                  >
                    {deadlinesError ?? tasksErrors.assignments ?? tasksErrors.tasks}
                  </div>
                )}

                {loadingTasks ? (
                  <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
                    Loading deadlines...
                  </GlassRow>
                ) : topDeadlines.length === 0 ? (
                  <GlassRow className="flex flex-col items-start gap-2">
                    <span className="text-[13px] text-[var(--vision-text-muted)]">
                      You&apos;re all caught up — no pending deadlines or tasks.
                    </span>
                    <Link to="/tasks">
                      <Button variant="secondary" size="sm" icon="add_task">
                        Add task
                      </Button>
                    </Link>
                  </GlassRow>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {topDeadlines.map((item) => {
                      const subject = item.subjectId ? subjectsById.get(item.subjectId) : undefined
                      const safeHref = getSafeExternalHref(item.referenceUrl)
                      const busy = busyDeadlineKey === item.key

                      return (
                        <GlassRow key={item.key} interactive className="flex flex-col gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="text-[14px] font-semibold leading-snug text-[var(--vision-text)] break-words">
                                {item.title}
                              </div>
                              <div className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
                                {subject ? `${subject.code} · ${subject.name}` : 'General task'}
                              </div>
                            </div>
                            <Badge
                              tone={
                                item.isOverdue
                                  ? 'error'
                                  : item.priority === 'high'
                                    ? 'secondary'
                                    : PRIORITY_TONE[item.priority]
                              }
                              icon={item.isOverdue ? 'error' : undefined}
                            >
                              {item.isOverdue ? 'Overdue' : item.priority}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--vision-text-secondary)]">
                            <span className="vision-tabular inline-flex items-center gap-1">
                              <Icon name="schedule" size={14} />
                              {item.displayDue}
                            </span>
                            <div className="flex items-center gap-2">
                              {safeHref && (
                                <a
                                  href={safeHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Open reference link for ${item.title}`}
                                  className="vision-focus-ring inline-flex items-center rounded text-[var(--vision-tertiary)] hover:underline"
                                >
                                  <Icon name="open_in_new" size={15} />
                                </a>
                              )}
                              <Button
                                size="sm"
                                variant="quiet"
                                icon="check"
                                disabled={busy}
                                onClick={() => handleCompleteDeadline(item)}
                                aria-label={`Mark "${item.title}" complete`}
                              >
                                Done
                              </Button>
                            </div>
                          </div>
                        </GlassRow>
                      )
                    })}
                  </div>
                )}
              </GlassCard>

              {/* Scheduled Revisions */}
              <GlassCard>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                    Scheduled Revisions
                  </h2>
                  <Link
                    to="/academics"
                    className="vision-focus-ring rounded-full text-[12px] font-semibold text-[var(--vision-primary)] hover:underline"
                  >
                    Syllabus
                  </Link>
                </div>

                {(revisionsError || academicsErrors.revisions) && (
                  <div
                    role="alert"
                    className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[12px] text-[var(--vision-error)]"
                  >
                    {revisionsError ?? academicsErrors.revisions}
                  </div>
                )}

                {loadingSemesterExtras ? (
                  <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
                    Loading revisions...
                  </GlassRow>
                ) : pendingRevisions.length === 0 ? (
                  <GlassRow className="flex flex-col items-start gap-2">
                    <span className="text-[13px] text-[var(--vision-text-muted)]">
                      No upcoming revisions scheduled.
                    </span>
                    <Link to="/academics">
                      <Button variant="secondary" size="sm" icon="event_repeat">
                        Open Academics
                      </Button>
                    </Link>
                  </GlassRow>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {pendingRevisions.map((rev) => {
                      const subject = subjectsById.get(rev.subject_id)
                      const topic = topicsById.get(rev.topic_id)
                      const busy = busyRevisionId === rev.id

                      return (
                        <GlassRow
                          key={rev.id}
                          interactive
                          className="flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="vision-tabular text-[11px] font-semibold text-[var(--vision-tertiary)]">
                                {subject?.code ?? 'SUBJ'}
                              </span>
                              <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                                {formatLocalDateDisplay(rev.scheduled_date)}
                                {rev.scheduled_time ? ` · ${rev.scheduled_time}` : ''}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[14px] font-medium leading-snug text-[var(--vision-text)] break-words">
                              {topic?.title ?? 'Scheduled topic'}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="quiet"
                            icon="done"
                            disabled={busy}
                            onClick={() => handleCompleteRevision(rev.id)}
                            aria-label={`Mark "${topic?.title ?? 'revision'}" complete`}
                            className="shrink-0"
                          >
                            Done
                          </Button>
                        </GlassRow>
                      )
                    })}
                  </div>
                )}
              </GlassCard>
            </div>
          </div>
        </>
      )}

      {/* Extra Lecture Modal */}
      <ExtraLectureModal
        open={extraModalOpen}
        onClose={() => setExtraModalOpen(false)}
        subjects={subjects}
        onCreateExtraLecture={createExtraLecture}
        onSuccess={(text) => setTimetableFeedback({ tone: 'primary', text })}
      />

      {/* Quick Mark Modal */}
      <QuickMarkModal
        open={quickMarkOpen}
        onClose={() => setQuickMarkOpen(false)}
        todayLectures={todayLectures}
        todayHoliday={todayHoliday}
        subjectsById={subjectsById}
        needsSyncToday={needsSyncToday}
        syncing={syncing}
        onSyncLectures={handleSyncLectures}
        onUpdateStatus={updateLectureStatus}
      />
    </div>
  )
}
