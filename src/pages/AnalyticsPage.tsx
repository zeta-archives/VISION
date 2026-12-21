import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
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
import {
  computeAssessmentsBreakdown,
  computeAttendanceTrendByMonth,
  computeSyllabusBreakdown,
  computeWorkExecution,
} from '../utils/analytics'
import { calculateAttendanceStats, calculateSubjectAttendance } from '../utils/attendance'
import { getTodayLocalISO } from '../utils/lectureGenerator'

export function AnalyticsPage() {
  const { profile } = useAuth()
  const {
    activeSemester,
    subjects,
    lectures,
    loadingSemesters,
    sectionErrors: academicErrors,
  } = useAcademic()
  const {
    topics,
    revisions,
    assessments,
    sectionErrors: academicsErrors,
  } = useAcademicsData()
  const { assignments, tasks, sectionErrors: tasksErrors } = useTasksData()

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all')

  const effectiveSubjectId =
    selectedSubjectId === 'all' || subjects.some((s) => s.id === selectedSubjectId)
      ? selectedSubjectId
      : 'all'

  // Compute local today & current timestamp inside component.
  const nowMs = Date.now()
  const todayIso = getTodayLocalISO()
  const defaultTarget = Number(profile?.default_attendance_target ?? 75)

  const subjectsById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects])

  const scopedSubjects = useMemo(
    () =>
      effectiveSubjectId === 'all'
        ? subjects
        : subjects.filter((s) => s.id === effectiveSubjectId),
    [subjects, effectiveSubjectId],
  )

  const scopedLectures = useMemo(
    () =>
      effectiveSubjectId === 'all'
        ? lectures
        : lectures.filter((l) => l.subject_id === effectiveSubjectId),
    [lectures, effectiveSubjectId],
  )

  const scopedTopics = useMemo(
    () =>
      effectiveSubjectId === 'all'
        ? topics
        : topics.filter((t) => t.subject_id === effectiveSubjectId),
    [topics, effectiveSubjectId],
  )

  const scopedRevisions = useMemo(
    () =>
      effectiveSubjectId === 'all'
        ? revisions
        : revisions.filter((r) => r.subject_id === effectiveSubjectId),
    [revisions, effectiveSubjectId],
  )

  const scopedAssignments = useMemo(
    () =>
      effectiveSubjectId === 'all'
        ? assignments
        : assignments.filter((a) => a.subject_id === effectiveSubjectId),
    [assignments, effectiveSubjectId],
  )

  const scopedTasks = useMemo(
    () =>
      effectiveSubjectId === 'all'
        ? tasks
        : tasks.filter((t) => t.subject_id === effectiveSubjectId),
    [tasks, effectiveSubjectId],
  )

  const scopedAssessments = useMemo(
    () =>
      effectiveSubjectId === 'all'
        ? assessments
        : assessments.filter((a) => a.subject_id === effectiveSubjectId),
    [assessments, effectiveSubjectId],
  )

  const activeTarget =
    effectiveSubjectId === 'all'
      ? defaultTarget
      : Number(subjectsById.get(effectiveSubjectId)?.min_attendance_pct ?? defaultTarget)

  const overallAttendance = useMemo(
    () => calculateAttendanceStats(scopedLectures, activeTarget),
    [scopedLectures, activeTarget],
  )

  const monthlyTrend = useMemo(
    () => computeAttendanceTrendByMonth(scopedLectures),
    [scopedLectures],
  )

  const syllabusSummary = useMemo(
    () => computeSyllabusBreakdown(scopedSubjects, scopedTopics),
    [scopedSubjects, scopedTopics],
  )

  const needsRevisionTopics = useMemo(
    () => scopedTopics.filter((t) => t.status === 'needs_revision').slice(0, 6),
    [scopedTopics],
  )

  const workSummary = useMemo(
    () =>
      computeWorkExecution(
        scopedAssignments,
        scopedTasks,
        scopedRevisions,
        nowMs,
        todayIso,
      ),
    [scopedAssignments, scopedTasks, scopedRevisions, nowMs, todayIso],
  )

  const assessmentsSummary = useMemo(
    () => computeAssessmentsBreakdown(scopedSubjects, scopedAssessments),
    [scopedSubjects, scopedAssessments],
  )

  // Donut stroke math for work completion
  const donutRadius = 44
  const donutCircumference = 2 * Math.PI * donutRadius
  const donutPct = workSummary.workCompletionPct ?? 0
  const donutDashOffset = donutCircumference * (1 - donutPct / 100)

  // SVG coordinates for monthly attendance trend (0..100 scale)
  const chartHeight = 156
  const plotLeft = 36
  const plotRight = 398
  const plotTop = 20
  const plotBottom = 126
  const plotHeight = plotBottom - plotTop
  const yForPct = (pct: number) => plotBottom - (Math.max(0, Math.min(100, pct)) / 100) * plotHeight
  const targetY = yForPct(activeTarget)

  const trendPoints = monthlyTrend.map((point, index) => {
    const x =
      monthlyTrend.length === 1
        ? (plotLeft + plotRight) / 2
        : plotLeft + (index / (monthlyTrend.length - 1)) * (plotRight - plotLeft)
    return {
      ...point,
      x,
      periodY: yForPct(point.periodPct),
      cumY: yForPct(point.cumulativePct),
    }
  })
  const cumPolyline = trendPoints.map((p) => `${p.x},${p.cumY}`).join(' ')
  const periodPolyline = trendPoints.map((p) => `${p.x},${p.periodY}`).join(' ')
  const areaPath =
    trendPoints.length >= 2
      ? `M ${trendPoints[0].x},${plotBottom} L ${trendPoints.map((p) => `${p.x},${p.cumY}`).join(' L ')} L ${trendPoints[trendPoints.length - 1].x},${plotBottom} Z`
      : ''

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Analytics"
        subtitle={
          activeSemester
            ? `${activeSemester.name} · Attendance, syllabus, work execution, and marks insights`
            : 'Attendance, syllabus progress, work execution, and assessment marks'
        }
        actions={
          <Link to="/settings">
            <Button variant="secondary" size="sm" icon="download">
              Export / Backup
            </Button>
          </Link>
        }
      />

      {loadingSemesters ? (
        <GlassCard>
          <p className="text-[13px] text-[var(--vision-text-muted)]">Loading analytics...</p>
        </GlassCard>
      ) : !activeSemester ? (
        <GlassCard className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">No active semester</h2>
            <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
              Create and activate a semester in Settings to view live academic analytics.
            </p>
          </div>
          <Link to="/settings">
            <Button variant="primary" icon="settings">
              Open Settings
            </Button>
          </Link>
        </GlassCard>
      ) : subjects.length === 0 ? (
        <GlassCard className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">Add your subjects first</h2>
            <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
              No subjects exist in <strong>{activeSemester.name}</strong> yet. Add subjects in Settings to start seeing live analytics.
            </p>
          </div>
          <Link to="/settings">
            <Button variant="primary" icon="settings">
              Go to Settings
            </Button>
          </Link>
        </GlassCard>
      ) : (
        <>
          {/* Subject filter pills */}
          <div
            className="vision-no-scrollbar flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="Filter analytics by subject"
          >
            <Button
              size="sm"
              variant={effectiveSubjectId === 'all' ? 'primary' : 'secondary'}
              onClick={() => setSelectedSubjectId('all')}
            >
              All subjects
            </Button>
            {subjects.map((subject) => (
              <Button
                key={subject.id}
                size="sm"
                variant={effectiveSubjectId === subject.id ? 'primary' : 'secondary'}
                onClick={() => setSelectedSubjectId(subject.id)}
              >
                {subject.code}
              </Button>
            ))}
          </div>

          {/* Top 4 KPI strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Overall Attendance"
              icon="fact_check"
              value={overallAttendance.held === 0 ? '—' : `${overallAttendance.currentPct.toFixed(1)}%`}
              supporting={
                overallAttendance.held === 0
                  ? `No held lectures · Target ${activeTarget}%`
                  : `${overallAttendance.attended}/${overallAttendance.held} lectures · Target ${activeTarget}%`
              }
              accent={
                overallAttendance.held === 0
                  ? 'neutral'
                  : overallAttendance.health === 'below'
                    ? 'error'
                    : overallAttendance.health === 'at_risk'
                      ? 'secondary'
                      : 'primary'
              }
            />
            <MetricCard
              label="Syllabus Progress"
              icon="menu_book"
              value={
                syllabusSummary.totals.completionPct === null
                  ? '—'
                  : `${syllabusSummary.totals.completionPct}%`
              }
              supporting={
                syllabusSummary.totals.total === 0
                  ? 'No syllabus topics yet'
                  : `${syllabusSummary.totals.completed}/${syllabusSummary.totals.total} completed · ${syllabusSummary.totals.needsRevision} need revision`
              }
              accent="tertiary"
            />
            <MetricCard
              label="Work Completion"
              icon="task_alt"
              value={
                workSummary.workCompletionPct === null
                  ? '—'
                  : `${workSummary.workCompletionPct}%`
              }
              supporting={
                workSummary.totalWorkItems === 0
                  ? 'No assignments or tasks yet'
                  : `${workSummary.completedWorkItems}/${workSummary.totalWorkItems} done · ${workSummary.totalOverdueWorkItems} overdue`
              }
              accent={workSummary.totalOverdueWorkItems > 0 ? 'secondary' : 'primary'}
            />
            <MetricCard
              label="Assessments Avg"
              icon="grade"
              value={
                assessmentsSummary.averagePct === null
                  ? '—'
                  : `${assessmentsSummary.averagePct}%`
              }
              supporting={
                assessmentsSummary.count === 0
                  ? 'No assessments recorded'
                  : assessmentsSummary.weightedPossible > 0
                    ? `Weighted: ${assessmentsSummary.weightedEarned}/${assessmentsSummary.weightedPossible}% configured`
                    : `Plain avg across ${assessmentsSummary.count} ${assessmentsSummary.count === 1 ? 'item' : 'items'}`
              }
              accent="primary"
            />
          </div>

          {/* Row 1: Attendance Trend + Subject Comparison */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <GlassCard className="lg:col-span-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                    Attendance Trend
                  </h2>
                  <p className="text-[12px] text-[var(--vision-text-muted)]">
                    Monthly period vs cumulative % (Present &amp; Absent only)
                  </p>
                </div>
                {monthlyTrend.length > 0 && (
                  <Badge tone="primary" mono>
                    Cum. {monthlyTrend[monthlyTrend.length - 1].cumulativePct}%
                  </Badge>
                )}
              </div>

              {academicErrors.lectures ? (
                <div
                  role="alert"
                  className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[12px] text-[var(--vision-error)]"
                >
                  Could not load lectures: {academicErrors.lectures}
                </div>
              ) : monthlyTrend.length === 0 ? (
                <GlassRow className="py-10 text-center text-[13px] text-[var(--vision-text-muted)]">
                  No held lectures recorded yet. Mark classes Present or Absent to plot attendance trends.
                </GlassRow>
              ) : (
                <>
                  <svg
                    viewBox={`0 0 420 ${chartHeight}`}
                    className="h-auto w-full"
                    role="img"
                    aria-label="Monthly attendance trend chart"
                  >
                    {[0, 25, 50, 75, 100].map((val) => {
                      const y = yForPct(val)
                      return (
                        <g key={val}>
                          <line
                            x1={plotLeft}
                            y1={y}
                            x2={plotRight}
                            y2={y}
                            stroke="var(--vision-gridline)"
                            strokeWidth="1"
                          />
                          <text
                            x="2"
                            y={y + 4}
                            fill="var(--vision-text-muted)"
                            fontSize="10"
                            fontFamily="var(--vision-font-mono)"
                          >
                            {val}%
                          </text>
                        </g>
                      )
                    })}
                    {/* Target threshold line */}
                    <line
                      x1={plotLeft}
                      y1={targetY}
                      x2={plotRight}
                      y2={targetY}
                      stroke="var(--vision-secondary)"
                      strokeDasharray="4 4"
                      strokeWidth="1.2"
                      opacity="0.9"
                    />
                    {areaPath && <path d={areaPath} fill="var(--vision-primary-soft)" />}
                    {trendPoints.length >= 2 && (
                      <>
                        <polyline
                          fill="none"
                          stroke="var(--vision-tertiary)"
                          strokeWidth="1.8"
                          strokeDasharray="4 3"
                          points={periodPolyline}
                        />
                        <polyline
                          fill="none"
                          stroke="var(--vision-primary)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={cumPolyline}
                        />
                      </>
                    )}
                    {trendPoints.map((p) => (
                      <g key={p.monthKey}>
                        <circle
                          cx={p.x}
                          cy={p.periodY}
                          r="3.2"
                          fill="var(--vision-tertiary)"
                        >
                          <title>{`${p.label} period: ${p.periodPct}% (${p.attended}/${p.held})`}</title>
                        </circle>
                        <circle
                          cx={p.x}
                          cy={p.cumY}
                          r="4"
                          fill="var(--vision-surface-lowest)"
                          stroke="var(--vision-primary)"
                          strokeWidth="2"
                        >
                          <title>{`${p.label} cumulative: ${p.cumulativePct}%`}</title>
                        </circle>
                        <text
                          x={p.x}
                          y="146"
                          textAnchor="middle"
                          fill="var(--vision-text-muted)"
                          fontSize="10"
                          fontFamily="var(--vision-font-mono)"
                        >
                          {p.label}
                        </text>
                      </g>
                    ))}
                  </svg>
                  <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-[var(--vision-text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[var(--vision-primary)]" />
                      Cumulative %
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[var(--vision-tertiary)]" />
                      Period %
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-0.5 w-3 bg-[var(--vision-secondary)]" />
                      Target ({activeTarget}%)
                    </span>
                  </div>
                </>
              )}
            </GlassCard>

            <GlassCard className="lg:col-span-6">
              <div className="mb-4">
                <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                  Subject Attendance Comparison
                </h2>
                <p className="text-[12px] text-[var(--vision-text-muted)]">
                  Per-subject target marker, counts, and safe-absence / recovery guidance
                </p>
              </div>

              {academicErrors.lectures ? (
                <div
                  role="alert"
                  className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[12px] text-[var(--vision-error)]"
                >
                  Could not load lectures: {academicErrors.lectures}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {scopedSubjects.map((subject) => {
                    const stats = calculateSubjectAttendance(subject, lectures, defaultTarget)
                    const tone: ProgressTone =
                      stats.held === 0
                        ? 'tertiary'
                        : stats.health === 'safe'
                          ? 'primary'
                          : stats.health === 'at_risk'
                            ? 'secondary'
                            : 'error'
                    const badgeTone: BadgeTone = stats.held === 0 ? 'neutral' : tone
                    const healthLabel =
                      stats.held === 0
                        ? 'No data'
                        : stats.health === 'safe'
                          ? 'Safe'
                          : stats.health === 'at_risk'
                            ? 'At risk'
                            : `Below ${stats.targetPct}%`

                    return (
                      <GlassRow key={subject.id} className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[var(--vision-text)]">
                            <span
                              className="mr-1.5 inline-block h-2 w-2 rounded-full"
                              style={{ backgroundColor: subject.color }}
                              aria-hidden="true"
                            />
                            {subject.code}
                            <span className="ml-2 font-normal text-[var(--vision-text-muted)]">
                              target {stats.targetPct}%
                            </span>
                          </span>
                          <Badge tone={badgeTone} mono>
                            {stats.held === 0 ? '—' : `${stats.currentPct.toFixed(1)}%`} · {healthLabel}
                          </Badge>
                        </div>
                        <ProgressBar
                          value={stats.held === 0 ? 0 : stats.currentPct}
                          target={stats.targetPct}
                          tone={tone}
                          label={`${subject.code} attendance ${stats.currentPct}%`}
                        />
                        <div className="vision-tabular flex flex-wrap justify-between gap-2 text-[11px] text-[var(--vision-text-muted)]">
                          <span>
                            H:{stats.held} · P:{stats.attended} · A:{stats.absent} · C:{stats.cancelled} · Pend:{stats.pending}
                          </span>
                          <span>
                            {stats.held === 0
                              ? '—'
                              : stats.recoveryCount === null
                                ? 'Target unreachable'
                                : stats.recoveryCount > 0
                                  ? `Attend +${stats.recoveryCount}`
                                  : stats.targetPct === 0
                                    ? 'No min'
                                    : `${stats.safeBunks} safe bunk${stats.safeBunks === 1 ? '' : 's'}`}
                          </span>
                        </div>
                      </GlassRow>
                    )
                  })}
                </div>
              )}
            </GlassCard>
          </div>

          {/* Row 2: Syllabus Breakdown + Work & Revisions Execution */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <GlassCard className="lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                    Syllabus Breakdown
                  </h2>
                  <p className="text-[12px] text-[var(--vision-text-muted)]">
                    Completed, in progress, needs revision, and not started topics
                  </p>
                </div>
                <Link
                  to="/academics"
                  className="vision-focus-ring rounded-full text-[12px] font-semibold text-[var(--vision-primary)] hover:underline"
                >
                  Academics
                </Link>
              </div>

              {academicsErrors.topics ? (
                <div
                  role="alert"
                  className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[12px] text-[var(--vision-error)]"
                >
                  Could not load syllabus topics: {academicsErrors.topics}
                </div>
              ) : syllabusSummary.totals.total === 0 ? (
                <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
                  No syllabus topics added yet for this selection.
                </GlassRow>
              ) : (
                <div className="flex flex-col gap-3">
                  {syllabusSummary.bySubject.map((row) => (
                    <GlassRow key={row.subject.id} className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-semibold text-[var(--vision-text)]">
                          {row.subject.code} · {row.subject.name}
                        </span>
                        <span className="vision-tabular text-[12px] text-[var(--vision-text-secondary)]">
                          {row.total === 0 ? 'No topics' : `${row.completionPct}% (${row.completed}/${row.total})`}
                        </span>
                      </div>
                      {row.total > 0 && (
                        <>
                          <div
                            className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--vision-track)]"
                            role="img"
                            aria-label={`${row.subject.code} syllabus distribution`}
                          >
                            {row.completed > 0 && (
                              <div
                                className="h-full bg-[var(--vision-primary)]"
                                style={{ width: `${(row.completed / row.total) * 100}%` }}
                              />
                            )}
                            {row.inProgress > 0 && (
                              <div
                                className="h-full bg-[var(--vision-tertiary)]"
                                style={{ width: `${(row.inProgress / row.total) * 100}%` }}
                              />
                            )}
                            {row.needsRevision > 0 && (
                              <div
                                className="h-full bg-[var(--vision-secondary)]"
                                style={{ width: `${(row.needsRevision / row.total) * 100}%` }}
                              />
                            )}
                          </div>
                          <div className="vision-tabular flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[var(--vision-text-muted)]">
                            <span className="text-[var(--vision-primary)]">Done: {row.completed}</span>
                            <span className="text-[var(--vision-tertiary)]">In progress: {row.inProgress}</span>
                            <span className="text-[var(--vision-secondary)]">Needs rev: {row.needsRevision}</span>
                            <span>Not started: {row.notStarted}</span>
                          </div>
                        </>
                      )}
                    </GlassRow>
                  ))}

                  {needsRevisionTopics.length > 0 && (
                    <div className="mt-1 border-t border-[var(--vision-glass-border-subtle)] pt-3">
                      <div className="mb-2 text-[12px] font-semibold text-[var(--vision-secondary)]">
                        Topics marked Needs Revision
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {needsRevisionTopics.map((topic) => (
                          <Link
                            key={topic.id}
                            to="/academics"
                            className="vision-focus-ring vision-glass-row vision-glass-row-interactive flex items-center justify-between gap-2 px-3 py-2 text-[12px]"
                          >
                            <span className="truncate text-[var(--vision-text)]">
                              <span className="vision-tabular mr-1.5 font-semibold text-[var(--vision-text-muted)]">
                                {subjectsById.get(topic.subject_id)?.code}
                              </span>
                              {topic.title}
                            </span>
                            <Icon name="arrow_forward" size={14} className="text-[var(--vision-text-muted)]" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </GlassCard>

            <GlassCard className="flex flex-col gap-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                    Work &amp; Revisions
                  </h2>
                  <p className="text-[12px] text-[var(--vision-text-muted)]">
                    Assignments, general tasks, and revision execution
                  </p>
                </div>
                <Link
                  to="/tasks"
                  className="vision-focus-ring rounded-full text-[12px] font-semibold text-[var(--vision-primary)] hover:underline"
                >
                  Tasks
                </Link>
              </div>

              {(tasksErrors.assignments || tasksErrors.tasks || academicsErrors.revisions) && (
                <div
                  role="alert"
                  className="vision-glass-row flex flex-col gap-1 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[12px] text-[var(--vision-error)]"
                >
                  {tasksErrors.assignments && <span>Assignments: {tasksErrors.assignments}</span>}
                  {tasksErrors.tasks && <span>Tasks: {tasksErrors.tasks}</span>}
                  {academicsErrors.revisions && <span>Revisions: {academicsErrors.revisions}</span>}
                </div>
              )}

              <div className="flex items-center justify-center py-1">
                <div className="relative flex h-[120px] w-[120px] items-center justify-center">
                  <svg
                    viewBox="0 0 112 112"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label={`Work completion rate ${workSummary.workCompletionPct ?? 0}%`}
                  >
                    <circle
                      cx="56"
                      cy="56"
                      r={donutRadius}
                      fill="none"
                      stroke="var(--vision-track)"
                      strokeWidth="10"
                    />
                    <circle
                      cx="56"
                      cy="56"
                      r={donutRadius}
                      fill="none"
                      stroke="var(--vision-tertiary)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={donutCircumference}
                      strokeDashoffset={donutDashOffset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span
                      className="vision-tabular text-[22px] font-bold text-[var(--vision-text)]"
                      style={{ fontFamily: 'var(--vision-font-display)' }}
                    >
                      {workSummary.workCompletionPct === null
                        ? '—'
                        : `${workSummary.workCompletionPct}%`}
                    </span>
                    <span className="vision-tabular text-[10px] text-[var(--vision-text-muted)]">
                      {workSummary.completedWorkItems}/{workSummary.totalWorkItems} done
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 text-[12px]">
                <GlassRow className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--vision-text)]">Assignments</span>
                  <span className="vision-tabular text-[var(--vision-text-secondary)]">
                    Not started {workSummary.assignmentsNotStarted} · In progress {workSummary.assignmentsInProgress} · Submitted {workSummary.assignmentsSubmitted} · Done {workSummary.assignmentsCompleted}
                    {workSummary.assignmentsOverdue > 0 && (
                      <span className="ml-1.5 text-[var(--vision-error)]">
                        ({workSummary.assignmentsOverdue} overdue)
                      </span>
                    )}
                  </span>
                </GlassRow>
                <GlassRow className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--vision-text)]">Tasks</span>
                  <span className="vision-tabular text-[var(--vision-text-secondary)]">
                    Upcoming {workSummary.tasksUpcoming} · Completed {workSummary.tasksCompleted}
                    {workSummary.tasksOverdue > 0 && (
                      <span className="ml-1.5 text-[var(--vision-error)]">
                        ({workSummary.tasksOverdue} overdue)
                      </span>
                    )}
                  </span>
                </GlassRow>
                <GlassRow className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--vision-text)]">Revisions</span>
                  <span className="vision-tabular text-[var(--vision-text-secondary)]">
                    Upcoming {workSummary.revisionsUpcoming} · Completed {workSummary.revisionsCompleted}
                    {workSummary.revisionsOverdue > 0 && (
                      <span className="ml-1.5 text-[var(--vision-error)]">
                        ({workSummary.revisionsOverdue} overdue)
                      </span>
                    )}
                  </span>
                </GlassRow>
              </div>
            </GlassCard>
          </div>

          {/* Row 3: Assessments & Marks Breakdown */}
          <GlassCard>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                  Assessments &amp; Marks Breakdown
                </h2>
                <p className="text-[12px] text-[var(--vision-text-muted)]">
                  Plain averages across recorded entries. Weighted totals show only configured weightages (never assumed as a final grade).
                </p>
              </div>
              {assessmentsSummary.weightedPossible > 0 && (
                <Badge tone="tertiary" mono>
                  Weighted: {assessmentsSummary.weightedEarned} / {assessmentsSummary.weightedPossible}%
                </Badge>
              )}
            </div>

            {academicsErrors.assessments ? (
              <div
                role="alert"
                className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[12px] text-[var(--vision-error)]"
              >
                Could not load assessments: {academicsErrors.assessments}
              </div>
            ) : assessmentsSummary.count === 0 ? (
              <GlassRow className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[13px] text-[var(--vision-text-muted)]">
                  No assessment marks recorded for this selection yet.
                </span>
                <Link to="/academics">
                  <Button variant="secondary" size="sm" icon="add">
                    Record marks
                  </Button>
                </Link>
              </GlassRow>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="flex flex-col gap-2.5">
                  <h3 className="text-[13px] font-bold text-[var(--vision-text-secondary)]">
                    By Subject
                  </h3>
                  {assessmentsSummary.bySubject.map((group) => (
                    <GlassRow key={group.key} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="truncate font-medium text-[var(--vision-text)]">
                          {group.label}
                        </span>
                        <span className="vision-tabular shrink-0 font-semibold text-[var(--vision-primary)]">
                          {group.obtainedTotal}/{group.maxTotal} ({group.avgPct}%)
                        </span>
                      </div>
                      <ProgressBar
                        value={group.avgPct}
                        tone={group.avgPct >= 75 ? 'primary' : 'secondary'}
                        label={`${group.label} average ${group.avgPct}%`}
                        heightClass="h-1.5"
                      />
                      {group.weightedPossible > 0 && (
                        <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                          Weighted configured: {group.weightedEarned}/{group.weightedPossible}% ({group.count} items)
                        </span>
                      )}
                    </GlassRow>
                  ))}
                </div>

                <div className="flex flex-col gap-2.5">
                  <h3 className="text-[13px] font-bold text-[var(--vision-text-secondary)]">
                    By Category
                  </h3>
                  {assessmentsSummary.byCategory.map((group) => (
                    <GlassRow key={group.key} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-medium text-[var(--vision-text)]">
                          {group.label}
                          <span className="ml-1.5 text-[11px] text-[var(--vision-text-muted)]">
                            ({group.count})
                          </span>
                        </span>
                        <span className="vision-tabular font-semibold text-[var(--vision-tertiary)]">
                          {group.obtainedTotal}/{group.maxTotal} ({group.avgPct}%)
                        </span>
                      </div>
                      <ProgressBar
                        value={group.avgPct}
                        tone="tertiary"
                        label={`${group.label} average ${group.avgPct}%`}
                        heightClass="h-1.5"
                      />
                    </GlassRow>
                  ))}
                </div>
              </div>
            )}
          </GlassCard>
        </>
      )}
    </div>
  )
}
