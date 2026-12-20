import { PageHeader } from '../components/layout/PageHeader'
import { Badge, GlassCard, GlassRow, ProgressBar } from '../components/ui'
import {
  getAttendancePct,
  getSubjectById,
  MOCK_ASSESSMENTS,
  MOCK_ATTENDANCE_TRENDS,
  MOCK_HEATMAP_DAYS,
  MOCK_SUBJECTS,
  MOCK_TASKS,
} from '../data/mockData'

const HEATMAP_OPACITY: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[var(--vision-glass-row)] border-[var(--vision-glass-border-subtle)]',
  1: 'bg-[var(--vision-error-soft)] border-[var(--vision-error-border)]',
  2: 'bg-[var(--vision-secondary-soft)] border-[var(--vision-secondary-border)]',
  3: 'bg-[var(--vision-primary-soft)] border-[var(--vision-primary-border)]',
  4: 'bg-[var(--vision-primary)]/45 border-[var(--vision-primary-border)]',
}

export function AnalyticsPage() {
  const completedTasks = MOCK_TASKS.filter((t) => t.isCompleted).length
  const totalTasks = MOCK_TASKS.length
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  // SVG line chart points for Attendance Trend (viewBox 0 0 420 150)
  const trendPoints = MOCK_ATTENDANCE_TRENDS.map((point, index) => {
    const x = 36 + (index / (MOCK_ATTENDANCE_TRENDS.length - 1)) * 356
    const minVal = 65
    const maxVal = 100
    const y = 122 - ((point.overallPct - minVal) / (maxVal - minVal)) * 96
    return { ...point, x, y }
  })
  const polyline = trendPoints.map((p) => `${p.x},${p.y}`).join(' ')
  const areaPath = `M ${trendPoints[0].x},122 L ${trendPoints.map((p) => `${p.x},${p.y}`).join(' L ')} L ${trendPoints[trendPoints.length - 1].x},122 Z`
  const targetY = 122 - ((75 - 65) / (100 - 65)) * 96

  // Donut stroke calculation for assignment completion rate
  const radius = 44
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - completionRate / 100)

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Analytics"
        subtitle="Attendance trends, subject standing, syllabus completion, assignments, and marks overview"
        actions={
          <Badge tone="tertiary" icon="analytics">
            Preview Visualizations
          </Badge>
        }
      />

      {/* Row 1: Attendance Trend + Subject Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                Attendance Trend
              </h2>
              <p className="text-[12px] text-[var(--vision-text-muted)]">
                Weekly cumulative attendance percentage vs 75% baseline
              </p>
            </div>
            <Badge tone="primary" mono>
              W6 · {MOCK_ATTENDANCE_TRENDS[MOCK_ATTENDANCE_TRENDS.length - 1].overallPct}%
            </Badge>
          </div>
          <svg
            viewBox="0 0 420 150"
            className="h-auto w-full"
            role="img"
            aria-label="Weekly attendance trend line chart from Week 1 to Week 6"
          >
            {/* Subtle horizontal gridlines */}
            {[70, 80, 90, 100].map((val) => {
              const y = 122 - ((val - 65) / (100 - 65)) * 96
              return (
                <g key={val}>
                  <line
                    x1="32"
                    y1={y}
                    x2="396"
                    y2={y}
                    stroke="var(--vision-gridline)"
                    strokeWidth="1"
                  />
                  <text
                    x="4"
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
            {/* 75% target line */}
            <line
              x1="32"
              y1={targetY}
              x2="396"
              y2={targetY}
              stroke="var(--vision-secondary)"
              strokeDasharray="4 4"
              strokeWidth="1.2"
              opacity="0.85"
            />
            <path d={areaPath} fill="var(--vision-primary-soft)" />
            <polyline
              fill="none"
              stroke="var(--vision-primary)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polyline}
            />
            {trendPoints.map((p) => (
              <g key={p.label}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4"
                  fill="var(--vision-surface-lowest)"
                  stroke="var(--vision-primary)"
                  strokeWidth="2"
                />
                <text
                  x={p.x}
                  y="142"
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
        </GlassCard>

        <GlassCard className="lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
              Subject Comparison
            </h2>
            <p className="text-[12px] text-[var(--vision-text-muted)]">
              Current attendance against each subject&apos;s target
            </p>
          </div>
          <div className="flex flex-col gap-3.5">
            {MOCK_SUBJECTS.map((subject) => {
              const pct = getAttendancePct(subject.attended, subject.held)
              const tone =
                pct < subject.minAttendancePct
                  ? 'error'
                  : pct < subject.minAttendancePct + 5
                    ? 'secondary'
                    : 'primary'
              return (
                <div key={subject.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[var(--vision-text)]">
                      {subject.code}
                      <span className="ml-2 font-normal text-[var(--vision-text-muted)]">
                        target {subject.minAttendancePct}%
                      </span>
                    </span>
                    <span className="vision-tabular font-semibold text-[var(--vision-text-secondary)]">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <ProgressBar
                    value={pct}
                    target={subject.minAttendancePct}
                    tone={tone}
                    label={`${subject.code} attendance ${pct}%`}
                  />
                </div>
              )
            })}
          </div>
        </GlassCard>
      </div>

      {/* Row 2: Attendance Heatmap + Assignment Completion Rate */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                Attendance Heatmap
              </h2>
              <p className="text-[12px] text-[var(--vision-text-muted)]">
                Recent teaching days (hover any cell for attendance summary)
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--vision-text-muted)]">
              <span>Missed</span>
              {([1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className={`h-3 w-3 rounded-[4px] border ${HEATMAP_OPACITY[lvl]}`}
                  aria-hidden="true"
                />
              ))}
              <span>Full</span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:grid-cols-7">
            {MOCK_HEATMAP_DAYS.map((day) => (
              <div
                key={day.date}
                title={`${day.date} (${day.label}): ${day.statusSummary}`}
                className={`flex h-12 flex-col items-center justify-center rounded-[10px] border text-center transition-transform hover:scale-[1.03] ${HEATMAP_OPACITY[day.level]}`}
              >
                <span className="vision-tabular text-[11px] font-semibold text-[var(--vision-text)]">
                  {day.date.slice(8)}
                </span>
                <span className="text-[10px] text-[var(--vision-text-muted)]">{day.label}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col items-center justify-between lg:col-span-4">
          <div className="w-full">
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
              Assignment Rate
            </h2>
            <p className="text-[12px] text-[var(--vision-text-muted)]">
              Completed vs total tracked items
            </p>
          </div>
          <div className="relative my-3 flex h-[120px] w-[120px] items-center justify-center">
            <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90" role="img" aria-label={`Assignment completion rate ${completionRate}%`}>
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="var(--vision-track)"
                strokeWidth="10"
              />
              <circle
                cx="56"
                cy="56"
                r={radius}
                fill="none"
                stroke="var(--vision-tertiary)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className="vision-tabular text-[24px] font-bold text-[var(--vision-text)]"
                style={{ fontFamily: 'var(--vision-font-display)' }}
              >
                {completionRate}%
              </span>
              <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                {completedTasks}/{totalTasks} done
              </span>
            </div>
          </div>
          <div className="flex w-full justify-between text-[12px] text-[var(--vision-text-secondary)]">
            <span>{totalTasks - completedTasks} remaining</span>
            <span className="text-[var(--vision-error)]">
              {MOCK_TASKS.filter((t) => t.isOverdue && !t.isCompleted).length} overdue
            </span>
          </div>
        </GlassCard>
      </div>

      {/* Row 3: Syllabus Completion + Marks Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard>
          <h2 className="mb-4 text-[18px] font-bold text-[var(--vision-text)]">
            Syllabus Completion
          </h2>
          <div className="flex flex-col gap-3">
            {MOCK_SUBJECTS.map((subject) => (
              <div key={subject.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-medium text-[var(--vision-text)]">
                    {subject.code} · {subject.name}
                  </span>
                  <span className="vision-tabular font-semibold text-[var(--vision-tertiary)]">
                    {subject.syllabusPct}%
                  </span>
                </div>
                <ProgressBar
                  value={subject.syllabusPct}
                  tone="tertiary"
                  label={`${subject.name} syllabus ${subject.syllabusPct}%`}
                />
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <h2 className="mb-4 text-[18px] font-bold text-[var(--vision-text)]">
            Marks Overview
          </h2>
          <div className="flex flex-col gap-2.5">
            {MOCK_ASSESSMENTS.map((a) => {
              const subject = getSubjectById(a.subjectId)
              const pct = Math.round((a.obtainedMarks / a.maxMarks) * 100)
              return (
                <GlassRow key={a.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="truncate font-medium text-[var(--vision-text)]">
                      {subject?.code} · {a.title}
                    </span>
                    <span className="vision-tabular shrink-0 font-semibold text-[var(--vision-primary)]">
                      {a.obtainedMarks}/{a.maxMarks} ({pct}%)
                    </span>
                  </div>
                  <ProgressBar
                    value={pct}
                    tone={pct >= 80 ? 'primary' : 'secondary'}
                    label={`${a.title} score ${pct}%`}
                    heightClass="h-1.5"
                  />
                </GlassRow>
              )
            })}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
