import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import {
  Badge,
  Button,
  GlassCard,
  GlassRow,
  Icon,
  Input,
  MetricCard,
  Modal,
  ProgressBar,
  Select,
  Textarea,
  type BadgeTone,
  type ProgressTone,
} from '../components/ui'
import {
  getAttendanceHealth,
  getAttendancePct,
  getRecoveryCount,
  getSafeBunkCount,
  getSubjectById,
  MOCK_REVISIONS,
  MOCK_SEMESTER,
  MOCK_SUBJECTS,
  MOCK_TASKS,
  MOCK_TODAY_LECTURES,
  TODAY_DISPLAY,
} from '../data/mockData'
import type { AttendanceStatus } from '../types/vision'

const STATUS_BADGE: Record<AttendanceStatus, { label: string; tone: BadgeTone; icon: string }> = {
  present: { label: 'Present', tone: 'primary', icon: 'check_circle' },
  absent: { label: 'Absent', tone: 'error', icon: 'cancel' },
  cancelled: { label: 'Cancelled', tone: 'neutral', icon: 'event_busy' },
  pending: { label: 'Pending', tone: 'secondary', icon: 'schedule' },
}

export function HomePage() {
  const [todayStatuses, setTodayStatuses] = useState<Record<string, AttendanceStatus>>(() =>
    Object.fromEntries(MOCK_TODAY_LECTURES.map((lec) => [lec.id, lec.status])),
  )
  const [extraModalOpen, setExtraModalOpen] = useState(false)
  const [quickMarkOpen, setQuickMarkOpen] = useState(false)
  const [completedRevs, setCompletedRevs] = useState<Record<string, boolean>>({})

  const totalAttended = MOCK_SUBJECTS.reduce((sum, s) => sum + s.attended, 0)
  const totalHeld = MOCK_SUBJECTS.reduce((sum, s) => sum + s.held, 0)
  const overallPct = getAttendancePct(totalAttended, totalHeld)

  const subjectsNeedingAttention = MOCK_SUBJECTS.filter((s) => {
    const pct = getAttendancePct(s.attended, s.held)
    return getAttendanceHealth(pct, s.minAttendancePct) !== 'safe'
  })

  const upcomingDeadlines = MOCK_TASKS.filter((t) => !t.isCompleted)
  const nextExamDays = 21

  const setLectureStatus = (id: string, status: AttendanceStatus) => {
    setTodayStatuses((prev) => ({ ...prev, [id]: status }))
  }

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Semester Overview"
        subtitle={`${TODAY_DISPLAY} · ${MOCK_TODAY_LECTURES.length} lectures today · ${MOCK_SEMESTER.daysRemaining} days left in ${MOCK_SEMESTER.name}`}
        actions={
          <>
            <Button variant="secondary" icon="add_circle" onClick={() => setExtraModalOpen(true)}>
              Extra Lecture
            </Button>
            <Button variant="primary" icon="bolt" onClick={() => setQuickMarkOpen(true)}>
              Quick Mark
            </Button>
          </>
        }
      />

      {/* 4-card metric strip (no study-time metrics) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Overall Attendance"
          icon="fact_check"
          value={`${overallPct.toFixed(1)}%`}
          supporting={`${totalAttended}/${totalHeld} lectures · Target ${MOCK_SEMESTER.defaultAttendanceTarget}%`}
          accent={overallPct >= MOCK_SEMESTER.defaultAttendanceTarget ? 'primary' : 'error'}
        />
        <MetricCard
          label="Needing Attention"
          icon="warning"
          value={`${subjectsNeedingAttention.length}`}
          supporting={
            subjectsNeedingAttention.length > 0
              ? subjectsNeedingAttention.map((s) => s.code).join(', ')
              : 'All subjects safely above target'
          }
          accent={subjectsNeedingAttention.length > 0 ? 'secondary' : 'primary'}
        />
        <MetricCard
          label="Upcoming Deadlines"
          icon="assignment_late"
          value={`${upcomingDeadlines.length}`}
          supporting={`${upcomingDeadlines.filter((t) => t.isOverdue).length} overdue · ${upcomingDeadlines.filter((t) => t.priority === 'high').length} high priority`}
          accent="secondary"
        />
        <MetricCard
          label="Next Exam"
          icon="event"
          value={`${nextExamDays}d`}
          supporting="Mid-Sem starts 11 Jan 2027"
          accent="tertiary"
        />
      </div>

      {/* 12-column 7/5 bento grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 columns */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          <GlassCard>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                  Today&apos;s Timetable
                </h2>
                <p className="text-[12px] text-[var(--vision-text-muted)]">
                  Quick mark actions update local preview state only.
                </p>
              </div>
              <Link
                to="/attendance"
                className="vision-focus-ring rounded-full text-[12px] font-semibold text-[var(--vision-primary)] hover:underline"
              >
                Full log
              </Link>
            </div>

            <div className="flex flex-col gap-2.5">
              {MOCK_TODAY_LECTURES.map((lecture) => {
                const subject = getSubjectById(lecture.subjectId)
                const currentStatus = todayStatuses[lecture.id] ?? lecture.status
                const meta = STATUS_BADGE[currentStatus]

                return (
                  <GlassRow key={lecture.id} interactive className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="vision-tabular shrink-0 rounded-[10px] border border-[var(--vision-glass-border-subtle)] bg-[var(--vision-surface-lowest)]/40 px-2.5 py-1.5 text-center text-[11px] font-semibold text-[var(--vision-text-secondary)]">
                        <div>{lecture.startTime}</div>
                        <div className="text-[var(--vision-text-muted)]">{lecture.endTime}</div>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: subject?.color ?? 'var(--vision-primary)' }}
                            aria-hidden="true"
                          />
                          <span className="vision-tabular text-[12px] font-semibold text-[var(--vision-text-muted)]">
                            {subject?.code}
                          </span>
                          <Badge tone={meta.tone} icon={meta.icon}>
                            {meta.label}
                          </Badge>
                        </div>
                        <div className="mt-0.5 truncate text-[14px] font-semibold text-[var(--vision-text)]">
                          {subject?.name}
                        </div>
                        <div className="text-[12px] text-[var(--vision-text-muted)]">
                          {lecture.room} · {subject?.faculty}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                      <Button
                        size="sm"
                        variant={currentStatus === 'present' ? 'primary' : 'secondary'}
                        onClick={() => setLectureStatus(lecture.id, 'present')}
                        aria-label={`Mark ${subject?.code} present`}
                      >
                        Present
                      </Button>
                      <Button
                        size="sm"
                        variant={currentStatus === 'absent' ? 'destructive' : 'secondary'}
                        onClick={() => setLectureStatus(lecture.id, 'absent')}
                        aria-label={`Mark ${subject?.code} absent`}
                      >
                        Absent
                      </Button>
                      <Button
                        size="sm"
                        variant="quiet"
                        onClick={() => setLectureStatus(lecture.id, 'cancelled')}
                        aria-label={`Cancel ${subject?.code}`}
                      >
                        Cancel
                      </Button>
                    </div>
                  </GlassRow>
                )
              })}
            </div>
          </GlassCard>

          <GlassCard>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                  Subjects &amp; Syllabus
                </h2>
                <p className="text-[12px] text-[var(--vision-text-muted)]">
                  Attendance target markers shown per subject (75% default).
                </p>
              </div>
              <Link
                to="/academics"
                className="vision-focus-ring rounded-full text-[12px] font-semibold text-[var(--vision-primary)] hover:underline"
              >
                Academics
              </Link>
            </div>

            <div className="flex flex-col gap-3">
              {MOCK_SUBJECTS.map((subject) => {
                const pct = getAttendancePct(subject.attended, subject.held)
                const health = getAttendanceHealth(pct, subject.minAttendancePct)
                const safeBunks = getSafeBunkCount(subject.attended, subject.held, subject.minAttendancePct)
                const recover = getRecoveryCount(subject.attended, subject.held, subject.minAttendancePct)
                const tone: ProgressTone =
                  health === 'safe' ? 'primary' : health === 'at_risk' ? 'secondary' : 'error'
                const badgeTone: BadgeTone = tone
                const badgeLabel =
                  health === 'safe' ? 'Safe' : health === 'at_risk' ? 'At risk' : `Below ${subject.minAttendancePct}%`

                return (
                  <GlassRow key={subject.id} className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: subject.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate text-[14px] font-semibold text-[var(--vision-text)]">
                            {subject.name}
                          </span>
                        </div>
                        <div className="vision-tabular mt-0.5 text-[11px] text-[var(--vision-text-muted)]">
                          {subject.code} · {subject.attended}/{subject.held} lectures · Syllabus {subject.syllabusPct}%
                        </div>
                      </div>
                      <Badge tone={badgeTone} mono>
                        {pct.toFixed(1)}% · {badgeLabel}
                      </Badge>
                    </div>

                    <ProgressBar
                      value={pct}
                      target={subject.minAttendancePct}
                      tone={tone}
                      label={`${subject.name} attendance ${pct}%`}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--vision-text-muted)]">
                      <span>
                        {recover > 0
                          ? `Attend next ${recover} lectures to reach ${subject.minAttendancePct}%.`
                          : safeBunks > 0
                            ? `Can safely miss ${safeBunks} more ${safeBunks === 1 ? 'lecture' : 'lectures'}.`
                            : `No safe absences left above ${subject.minAttendancePct}%.`}
                      </span>
                      <span className="vision-tabular text-[11px]">
                        {subject.remainingPlanned} planned left
                      </span>
                    </div>
                  </GlassRow>
                )
              })}
            </div>
          </GlassCard>
        </div>

        {/* Right 5 columns */}
        <div className="flex flex-col gap-6 lg:col-span-5">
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

            <div className="flex flex-col gap-2.5">
              {upcomingDeadlines.map((item) => {
                const subject = getSubjectById(item.subjectId)
                return (
                  <GlassRow key={item.id} interactive className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[var(--vision-text)]">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
                          {subject ? `${subject.code} · ${subject.name}` : 'General task'}
                        </div>
                      </div>
                      <Badge
                        tone={item.isOverdue ? 'error' : item.priority === 'high' ? 'secondary' : 'neutral'}
                        icon={item.isOverdue ? 'error' : undefined}
                      >
                        {item.isOverdue ? 'Overdue' : item.priority}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[12px] text-[var(--vision-text-secondary)]">
                      <span className="vision-tabular inline-flex items-center gap-1">
                        <Icon name="schedule" size={14} />
                        {item.displayDue}
                      </span>
                      <span className="capitalize text-[var(--vision-text-muted)]">
                        {item.status.replace('_', ' ')}
                      </span>
                    </div>
                  </GlassRow>
                )
              })}
            </div>
          </GlassCard>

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

            <div className="flex flex-col gap-2.5">
              {MOCK_REVISIONS.map((rev) => {
                const subject = getSubjectById(rev.subjectId)
                const isDone = Boolean(completedRevs[rev.id])
                return (
                  <GlassRow key={rev.id} interactive className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="vision-tabular text-[11px] font-semibold text-[var(--vision-tertiary)]">
                          {subject?.code}
                        </span>
                        <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                          {rev.displayDate} · {rev.scheduledTime}
                        </span>
                      </div>
                      <div
                        className={`mt-0.5 truncate text-[14px] font-medium ${
                          isDone ? 'text-[var(--vision-text-muted)] line-through' : 'text-[var(--vision-text)]'
                        }`}
                      >
                        {rev.topicTitle}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={isDone ? 'secondary' : 'quiet'}
                      icon={isDone ? 'check' : 'done'}
                      onClick={() => setCompletedRevs((prev) => ({ ...prev, [rev.id]: !prev[rev.id] }))}
                      aria-label={isDone ? `Mark ${rev.topicTitle} incomplete` : `Mark ${rev.topicTitle} revised`}
                    >
                      {isDone ? 'Done' : 'Revise'}
                    </Button>
                  </GlassRow>
                )
              })}
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Extra Lecture stub modal */}
      <Modal
        open={extraModalOpen}
        onClose={() => setExtraModalOpen(false)}
        title="Add Extra Lecture"
        description="Preview form — extra lecture persistence connects with the Attendance module in a later phase."
        footer={
          <>
            <Button variant="quiet" onClick={() => setExtraModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" icon="add_circle" onClick={() => setExtraModalOpen(false)}>
              Save preview
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Select label="Subject" defaultValue={MOCK_SUBJECTS[0].id}>
            {MOCK_SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Date" type="date" defaultValue="2026-12-21" />
            <Input label="Time" type="time" defaultValue="16:00" />
          </div>
          <Select label="Attendance status" defaultValue="pending">
            <option value="pending">Pending</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
          </Select>
          <Textarea label="Notes (optional)" placeholder="e.g., Doubt-solving session before mid-sem" />
        </div>
      </Modal>

      {/* Quick Mark stub modal */}
      <Modal
        open={quickMarkOpen}
        onClose={() => setQuickMarkOpen(false)}
        title="Quick Mark Today's Lectures"
        description="Update attendance for today's scheduled classes."
        footer={
          <Button variant="primary" onClick={() => setQuickMarkOpen(false)}>
            Done
          </Button>
        }
      >
        <div className="flex flex-col gap-2.5">
          {MOCK_TODAY_LECTURES.map((lec) => {
            const subject = getSubjectById(lec.subjectId)
            const status = todayStatuses[lec.id] ?? lec.status
            return (
              <GlassRow key={lec.id} className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-[14px] font-semibold text-[var(--vision-text)]">
                    {subject?.code} · {subject?.name}
                  </div>
                  <div className="vision-tabular text-[12px] text-[var(--vision-text-muted)]">
                    {lec.startTime}–{lec.endTime} · {lec.room}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant={status === 'present' ? 'primary' : 'secondary'}
                    onClick={() => setLectureStatus(lec.id, 'present')}
                  >
                    P
                  </Button>
                  <Button
                    size="sm"
                    variant={status === 'absent' ? 'destructive' : 'secondary'}
                    onClick={() => setLectureStatus(lec.id, 'absent')}
                  >
                    A
                  </Button>
                  <Button
                    size="sm"
                    variant={status === 'cancelled' ? 'secondary' : 'quiet'}
                    onClick={() => setLectureStatus(lec.id, 'cancelled')}
                  >
                    C
                  </Button>
                </div>
              </GlassRow>
            )
          })}
        </div>
      </Modal>
    </div>
  )
}
