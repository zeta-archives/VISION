import { useMemo, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import {
  Badge,
  Button,
  GlassCard,
  GlassRow,
  Input,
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
  getProjectedEndPct,
  getRecoveryCount,
  getSafeBunkCount,
  getSubjectById,
  MOCK_LECTURE_HISTORY,
  MOCK_SEMESTER,
  MOCK_SUBJECTS,
} from '../data/mockData'
import type { AttendanceStatus } from '../types/vision'

const STATUS_META: Record<AttendanceStatus, { label: string; tone: BadgeTone; icon: string }> = {
  present: { label: 'Present', tone: 'primary', icon: 'check_circle' },
  absent: { label: 'Absent', tone: 'error', icon: 'cancel' },
  cancelled: { label: 'Cancelled', tone: 'neutral', icon: 'event_busy' },
  pending: { label: 'Pending', tone: 'secondary', icon: 'schedule' },
}

export function AttendancePage() {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all')
  const [extraModalOpen, setExtraModalOpen] = useState(false)
  const [dayOffModalOpen, setDayOffModalOpen] = useState(false)

  const totalAttended = MOCK_SUBJECTS.reduce((sum, s) => sum + s.attended, 0)
  const totalHeld = MOCK_SUBJECTS.reduce((sum, s) => sum + s.held, 0)
  const totalCancelled = MOCK_SUBJECTS.reduce((sum, s) => sum + s.cancelled, 0)
  const totalRemaining = MOCK_SUBJECTS.reduce((sum, s) => sum + s.remainingPlanned, 0)
  const overallPct = getAttendancePct(totalAttended, totalHeld)

  const filteredSubjects = useMemo(
    () =>
      selectedSubjectId === 'all'
        ? MOCK_SUBJECTS
        : MOCK_SUBJECTS.filter((s) => s.id === selectedSubjectId),
    [selectedSubjectId],
  )

  const groupedHistory = useMemo(() => {
    const items =
      selectedSubjectId === 'all'
        ? MOCK_LECTURE_HISTORY
        : MOCK_LECTURE_HISTORY.filter((l) => l.subjectId === selectedSubjectId)

    const map = new Map<string, { displayDate: string; lectures: typeof items }>()
    for (const item of items) {
      const existing = map.get(item.date)
      if (existing) {
        existing.lectures.push(item)
      } else {
        map.set(item.date, { displayDate: item.displayDate, lectures: [item] })
      }
    }
    return Array.from(map.entries())
  }, [selectedSubjectId])

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Attendance"
        subtitle={`Default requirement ${MOCK_SEMESTER.defaultAttendanceTarget}% per subject (individually overridable) · ${totalRemaining} planned lectures left`}
        actions={
          <>
            <Button variant="secondary" icon="event_busy" onClick={() => setDayOffModalOpen(true)}>
              Mark Day Off
            </Button>
            <Button variant="primary" icon="add_circle" onClick={() => setExtraModalOpen(true)}>
              Extra Lecture
            </Button>
          </>
        }
      />

      {/* Overall attendance summary */}
      <GlassCard>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="text-[12px] font-semibold tracking-[0.04em] text-[var(--vision-text-muted)] uppercase">
              Overall Semester Standing
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-3">
              <span
                className="vision-tabular text-[34px] font-bold text-[var(--vision-primary)]"
                style={{ fontFamily: 'var(--vision-font-display)' }}
              >
                {overallPct.toFixed(1)}%
              </span>
              <Badge tone={overallPct >= MOCK_SEMESTER.defaultAttendanceTarget ? 'primary' : 'error'} icon="verified">
                {overallPct >= MOCK_SEMESTER.defaultAttendanceTarget ? 'Above 75% baseline' : 'Below baseline'}
              </Badge>
            </div>
            <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
              Subject-level thresholds govern eligibility. Cancelled and pending lectures are excluded from held totals.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <GlassRow className="min-w-[84px] text-center">
              <div className="vision-tabular text-[18px] font-bold text-[var(--vision-text)]">{totalAttended}</div>
              <div className="text-[11px] text-[var(--vision-text-muted)]">Attended</div>
            </GlassRow>
            <GlassRow className="min-w-[84px] text-center">
              <div className="vision-tabular text-[18px] font-bold text-[var(--vision-error)]">{totalHeld - totalAttended}</div>
              <div className="text-[11px] text-[var(--vision-text-muted)]">Missed</div>
            </GlassRow>
            <GlassRow className="min-w-[84px] text-center">
              <div className="vision-tabular text-[18px] font-bold text-[var(--vision-text-secondary)]">{totalCancelled}</div>
              <div className="text-[11px] text-[var(--vision-text-muted)]">Cancelled</div>
            </GlassRow>
          </div>
        </div>
        <div className="mt-4">
          <ProgressBar
            value={overallPct}
            target={MOCK_SEMESTER.defaultAttendanceTarget}
            tone={overallPct >= MOCK_SEMESTER.defaultAttendanceTarget ? 'primary' : 'error'}
            label={`Overall attendance ${overallPct}%`}
            heightClass="h-2.5"
          />
        </div>
      </GlassCard>

      {/* Subject filter pills */}
      <div className="vision-no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by subject">
        <Button
          size="sm"
          variant={selectedSubjectId === 'all' ? 'primary' : 'secondary'}
          onClick={() => setSelectedSubjectId('all')}
        >
          All subjects
        </Button>
        {MOCK_SUBJECTS.map((subject) => (
          <Button
            key={subject.id}
            size="sm"
            variant={selectedSubjectId === subject.id ? 'primary' : 'secondary'}
            onClick={() => setSelectedSubjectId(subject.id)}
          >
            {subject.code}
          </Button>
        ))}
      </div>

      {/* Subject-wise attendance cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filteredSubjects.map((subject) => {
          const pct = getAttendancePct(subject.attended, subject.held)
          const missed = subject.held - subject.attended
          const health = getAttendanceHealth(pct, subject.minAttendancePct)
          const safeBunks = getSafeBunkCount(subject.attended, subject.held, subject.minAttendancePct)
          const recover = getRecoveryCount(subject.attended, subject.held, subject.minAttendancePct)
          const projectedEnd = getProjectedEndPct(subject.attended, subject.held, subject.remainingPlanned)
          const tone: ProgressTone =
            health === 'safe' ? 'primary' : health === 'at_risk' ? 'secondary' : 'error'
          const label =
            health === 'safe' ? 'Safe' : health === 'at_risk' ? 'At risk' : `Below ${subject.minAttendancePct}%`

          return (
            <GlassCard key={subject.id} compact className="flex flex-col gap-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: subject.color }}
                      aria-hidden="true"
                    />
                    <span className="vision-tabular text-[12px] font-semibold text-[var(--vision-text-muted)]">
                      {subject.code} · Target {subject.minAttendancePct}%
                    </span>
                  </div>
                  <h2 className="mt-1 truncate text-[16px] font-bold text-[var(--vision-text)]">
                    {subject.name}
                  </h2>
                </div>
                <Badge tone={tone} mono>
                  {pct.toFixed(1)}% · {label}
                </Badge>
              </div>

              <ProgressBar
                value={pct}
                target={subject.minAttendancePct}
                tone={tone}
                label={`${subject.name} attendance ${pct}%`}
              />

              <div className="grid grid-cols-4 gap-2 text-center">
                <GlassRow className="px-2 py-2">
                  <div className="vision-tabular text-[14px] font-bold text-[var(--vision-text)]">{subject.held}</div>
                  <div className="text-[11px] text-[var(--vision-text-muted)]">Held</div>
                </GlassRow>
                <GlassRow className="px-2 py-2">
                  <div className="vision-tabular text-[14px] font-bold text-[var(--vision-primary)]">{subject.attended}</div>
                  <div className="text-[11px] text-[var(--vision-text-muted)]">Attended</div>
                </GlassRow>
                <GlassRow className="px-2 py-2">
                  <div className="vision-tabular text-[14px] font-bold text-[var(--vision-error)]">{missed}</div>
                  <div className="text-[11px] text-[var(--vision-text-muted)]">Missed</div>
                </GlassRow>
                <GlassRow className="px-2 py-2">
                  <div className="vision-tabular text-[14px] font-bold text-[var(--vision-tertiary)]">{subject.remainingPlanned}</div>
                  <div className="text-[11px] text-[var(--vision-text-muted)]">Left</div>
                </GlassRow>
              </div>

              <div className="flex flex-col gap-1 border-t border-[var(--vision-glass-border-subtle)] pt-2.5 text-[12px]">
                <span className={recover > 0 ? 'font-medium text-[var(--vision-error)]' : 'text-[var(--vision-text-secondary)]'}>
                  {recover > 0
                    ? `Attend the next ${recover} consecutive lectures to recover to ${subject.minAttendancePct}%.`
                    : safeBunks > 0
                      ? `Safe to miss up to ${safeBunks} additional ${safeBunks === 1 ? 'lecture' : 'lectures'} right now.`
                      : `No safe additional absences available above ${subject.minAttendancePct}%.`}
                </span>
                <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                  End-of-semester ceiling (if all {subject.remainingPlanned} attended): {projectedEnd.toFixed(1)}%
                </span>
              </div>
            </GlassCard>
          )
        })}
      </div>

      {/* Lecture history grouped by date */}
      <GlassCard>
        <h2 className="mb-4 text-[18px] font-bold text-[var(--vision-text)]">Lecture History</h2>
        <div className="flex flex-col gap-5">
          {groupedHistory.map(([date, group]) => (
            <div key={date} className="flex flex-col gap-2">
              <h3 className="vision-tabular text-[12px] font-semibold tracking-[0.04em] text-[var(--vision-text-muted)] uppercase">
                {group.displayDate}
              </h3>
              <div className="flex flex-col gap-2">
                {group.lectures.map((lec) => {
                  const subject = getSubjectById(lec.subjectId)
                  const meta = STATUS_META[lec.status]
                  return (
                    <GlassRow
                      key={lec.id}
                      interactive
                      className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="vision-tabular text-[12px] font-semibold text-[var(--vision-text-secondary)]">
                            {lec.startTime}–{lec.endTime}
                          </span>
                          <span className="text-[14px] font-semibold text-[var(--vision-text)]">
                            {subject?.code} · {subject?.name}
                          </span>
                          {lec.isExtra && (
                            <Badge tone="tertiary" icon="add">
                              Extra
                            </Badge>
                          )}
                        </div>
                        <div className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
                          {lec.room}
                          {lec.notes ? ` · ${lec.notes}` : ''}
                        </div>
                      </div>
                      <Badge tone={meta.tone} icon={meta.icon} className="w-fit shrink-0">
                        {meta.label}
                      </Badge>
                    </GlassRow>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Extra Lecture stub modal */}
      <Modal
        open={extraModalOpen}
        onClose={() => setExtraModalOpen(false)}
        title="Add Extra Lecture"
        description="Unscheduled classes count toward held and attended totals once saved (Phase 3)."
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
            <Input label="Start time (optional)" type="time" defaultValue="16:00" />
          </div>
          <Select label="Initial status" defaultValue="pending">
            <option value="pending">Pending</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
          </Select>
          <Textarea label="Note (optional)" placeholder="e.g., Makeup class for cancelled Thursday slot" />
        </div>
      </Modal>

      {/* Day Off stub modal */}
      <Modal
        open={dayOffModalOpen}
        onClose={() => setDayOffModalOpen(false)}
        title="Mark Day Off / Holiday"
        description="Removes future planned lectures on that date without erasing historical attendance."
        footer={
          <>
            <Button variant="quiet" onClick={() => setDayOffModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" icon="event_busy" onClick={() => setDayOffModalOpen(false)}>
              Mark preview
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input label="Date" type="date" defaultValue="2026-12-28" />
          <Input label="Reason / Title" placeholder="e.g., Department symposium" />
          <Select label="Category" defaultValue="day_off">
            <option value="day_off">One-off day off</option>
            <option value="college">College holiday</option>
            <option value="public">Public holiday</option>
            <option value="personal">Personal non-teaching day</option>
          </Select>
        </div>
      </Modal>
    </div>
  )
}
