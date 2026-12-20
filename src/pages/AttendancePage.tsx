import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import {
  Badge,
  Button,
  GlassCard,
  GlassRow,
  Icon,
  Input,
  Modal,
  ProgressBar,
  Select,
  Textarea,
  type BadgeTone,
  type ProgressTone,
} from '../components/ui'
import { useAcademic } from '../contexts/AcademicContext'
import { useAuth } from '../contexts/AuthContext'
import type { HolidayType, Lecture, LectureStatus } from '../types/academic'
import { calculateAttendanceStats, calculateSubjectAttendance } from '../utils/attendance'
import { formatLocalDateDisplay, getTodayLocalISO } from '../utils/lectureGenerator'

const STATUS_META: Record<LectureStatus, { label: string; tone: BadgeTone; icon: string }> = {
  present: { label: 'Present', tone: 'primary', icon: 'check_circle' },
  absent: { label: 'Absent', tone: 'error', icon: 'cancel' },
  cancelled: { label: 'Cancelled', tone: 'neutral', icon: 'event_busy' },
  pending: { label: 'Pending', tone: 'secondary', icon: 'schedule' },
}

export function AttendancePage() {
  const { profile } = useAuth()
  const {
    activeSemester,
    subjects,
    timetableEntries,
    lectures,
    loadingSemesters,
    loadingSemesterData,
    loadingLectures,
    sectionErrors,
    generateMissingLectures,
    createExtraLecture,
    updateLectureStatus,
    updateLectureNotes,
    deleteLecture,
    markDayOff,
  } = useAcademic()

  const defaultTarget = Number(profile?.default_attendance_target ?? 75)

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all')
  const [syncing, setSyncing] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'primary' | 'secondary' | 'error'; text: string } | null>(null)
  const [updatingLectureId, setUpdatingLectureId] = useState<string | null>(null)

  // Extra Lecture modal state
  const [extraModalOpen, setExtraModalOpen] = useState(false)
  const [extraSubjectId, setExtraSubjectId] = useState('')
  const [extraDate, setExtraDate] = useState(getTodayLocalISO)
  const [extraStartTime, setExtraStartTime] = useState('16:00')
  const [extraEndTime, setExtraEndTime] = useState('17:00')
  const [extraStatus, setExtraStatus] = useState<LectureStatus>('present')
  const [extraNotes, setExtraNotes] = useState('')
  const [extraError, setExtraError] = useState<string | null>(null)
  const [savingExtra, setSavingExtra] = useState(false)

  // Day Off modal state
  const [dayOffModalOpen, setDayOffModalOpen] = useState(false)
  const [dayOffDate, setDayOffDate] = useState(getTodayLocalISO)
  const [dayOffTitle, setDayOffTitle] = useState('')
  const [dayOffType, setDayOffType] = useState<HolidayType>('day_off')
  const [dayOffError, setDayOffError] = useState<string | null>(null)
  const [savingDayOff, setSavingDayOff] = useState(false)

  // Notes edit modal state
  const [noteTarget, setNoteTarget] = useState<Lecture | null>(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [noteError, setNoteError] = useState<string | null>(null)

  // Delete extra lecture state
  const [deleteTarget, setDeleteTarget] = useState<Lecture | null>(null)
  const [deletingLecture, setDeletingLecture] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const overallStats = useMemo(
    () => calculateAttendanceStats(lectures, defaultTarget),
    [lectures, defaultTarget],
  )

  const subjectsById = useMemo(
    () => new Map(subjects.map((sub) => [sub.id, sub])),
    [subjects],
  )

  const filteredSubjects = useMemo(
    () =>
      selectedSubjectId === 'all'
        ? subjects
        : subjects.filter((s) => s.id === selectedSubjectId),
    [subjects, selectedSubjectId],
  )

  const groupedHistory = useMemo(() => {
    const items =
      selectedSubjectId === 'all'
        ? lectures
        : lectures.filter((l) => l.subject_id === selectedSubjectId)

    const map = new Map<string, { displayDate: string; lectures: Lecture[] }>()
    for (const item of items) {
      const existing = map.get(item.lecture_date)
      if (existing) {
        existing.lectures.push(item)
      } else {
        map.set(item.lecture_date, {
          displayDate: formatLocalDateDisplay(item.lecture_date),
          lectures: [item],
        })
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]))
  }, [lectures, selectedSubjectId])

  const handleSyncLectures = async () => {
    setFeedback(null)
    setSyncing(true)
    const result = await generateMissingLectures()
    setSyncing(false)

    if (result.error || !result.data) {
      setFeedback({ tone: 'error', text: result.error ?? 'Could not generate lectures.' })
      return
    }

    const { insertedCount, skippedExisting, skippedHolidays } = result.data
    if (insertedCount === 0) {
      setFeedback({
        tone: 'secondary',
        text: `Already synced — no new lectures needed (${skippedExisting} existing, ${skippedHolidays} skipped for holidays).`,
      })
    } else {
      setFeedback({
        tone: 'primary',
        text: `Generated ${insertedCount} new ${insertedCount === 1 ? 'lecture' : 'lectures'} (${skippedExisting} existing preserved, ${skippedHolidays} skipped for holidays).`,
      })
    }
  }

  const handleStatusChange = async (lectureId: string, status: LectureStatus) => {
    setFeedback(null)
    setUpdatingLectureId(lectureId)
    const result = await updateLectureStatus(lectureId, status)
    setUpdatingLectureId(null)
    if (result.error) {
      setFeedback({ tone: 'error', text: `Could not update status: ${result.error}` })
    }
  }

  const openExtraModal = () => {
    setExtraSubjectId(
      selectedSubjectId !== 'all' ? selectedSubjectId : subjects[0]?.id ?? '',
    )
    setExtraDate(getTodayLocalISO())
    setExtraStartTime('16:00')
    setExtraEndTime('17:00')
    setExtraStatus('present')
    setExtraNotes('')
    setExtraError(null)
    setExtraModalOpen(true)
  }

  const handleSaveExtra = async (event: FormEvent) => {
    event.preventDefault()
    setExtraError(null)
    if (!extraSubjectId) {
      setExtraError('Select a subject.')
      return
    }
    if (!extraDate) {
      setExtraError('Select a date.')
      return
    }

    setSavingExtra(true)
    const result = await createExtraLecture({
      subject_id: extraSubjectId,
      lecture_date: extraDate,
      start_time: extraStartTime || null,
      end_time: extraEndTime || null,
      status: extraStatus,
      notes: extraNotes.trim() || null,
    })
    setSavingExtra(false)

    if (result.error) {
      setExtraError(result.error)
      return
    }

    setExtraModalOpen(false)
    setFeedback({ tone: 'primary', text: 'Extra lecture added.' })
  }

  const openDayOffModal = () => {
    setDayOffDate(getTodayLocalISO())
    setDayOffTitle('')
    setDayOffType('day_off')
    setDayOffError(null)
    setDayOffModalOpen(true)
  }

  const handleSaveDayOff = async (event: FormEvent) => {
    event.preventDefault()
    setDayOffError(null)
    if (!dayOffDate) {
      setDayOffError('Select a date.')
      return
    }
    if (!dayOffTitle.trim()) {
      setDayOffError('Enter a reason or title.')
      return
    }

    setSavingDayOff(true)
    const result = await markDayOff(dayOffDate, dayOffTitle.trim(), dayOffType)
    setSavingDayOff(false)

    if (result.data?.partialError) {
      setDayOffModalOpen(false)
      setFeedback({ tone: 'error', text: result.data.partialError })
      return
    }

    if (result.error || !result.data) {
      setDayOffError(result.error ?? 'Could not mark day off.')
      return
    }

    setDayOffModalOpen(false)
    setFeedback({
      tone: 'primary',
      text: `Marked ${dayOffDate} as "${result.data.holiday.title}" and cancelled ${result.data.cancelledCount} pending ${result.data.cancelledCount === 1 ? 'lecture' : 'lectures'}.`,
    })
  }

  const handleSaveNote = async (event: FormEvent) => {
    event.preventDefault()
    if (!noteTarget) return
    setNoteError(null)
    setSavingNote(true)
    const result = await updateLectureNotes(noteTarget.id, noteDraft)
    setSavingNote(false)
    if (result.error) {
      setNoteError(result.error)
      return
    }
    setNoteTarget(null)
  }

  const handleDeleteLecture = async () => {
    if (!deleteTarget) return
    setDeleteError(null)
    setDeletingLecture(true)
    const result = await deleteLecture(deleteTarget.id)
    setDeletingLecture(false)
    if (result.error) {
      setDeleteError(result.error)
      return
    }
    setDeleteTarget(null)
    setFeedback({ tone: 'secondary', text: 'Lecture removed.' })
  }

  const canAddExtra = Boolean(activeSemester) && subjects.length > 0
  const canSync = Boolean(activeSemester) && timetableEntries.length > 0

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Attendance"
        subtitle={
          activeSemester
            ? `${activeSemester.name} · Default target ${defaultTarget}% per subject · ${overallStats.pending} pending lectures left`
            : `Default requirement ${defaultTarget}% per subject (individually overridable)`
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon="sync"
              disabled={!canSync || syncing}
              onClick={handleSyncLectures}
            >
              {syncing ? 'Syncing...' : 'Generate / Sync'}
            </Button>
            <Button
              variant="secondary"
              icon="event_busy"
              disabled={!activeSemester}
              onClick={openDayOffModal}
            >
              Mark Day Off
            </Button>
            <Button
              variant="primary"
              icon="add_circle"
              disabled={!canAddExtra}
              onClick={openExtraModal}
            >
              Extra Lecture
            </Button>
          </>
        }
      />

      {feedback && (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`vision-glass-row flex items-center justify-between gap-3 px-4 py-3 text-[13px] ${
            feedback.tone === 'error'
              ? 'border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] text-[var(--vision-error)]'
              : feedback.tone === 'secondary'
                ? 'border-[var(--vision-secondary-border)] bg-[var(--vision-secondary-soft)] text-[var(--vision-text)]'
                : 'border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)] text-[var(--vision-text)]'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="vision-focus-ring cursor-pointer rounded-full p-1 text-[var(--vision-text-muted)] hover:text-[var(--vision-text)]"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}

      {sectionErrors.lectures && (
        <div
          role="alert"
          className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-4 py-3 text-[13px] text-[var(--vision-error)]"
        >
          Could not load lectures: {sectionErrors.lectures}
        </div>
      )}

      {/* Setup empty states */}
      {loadingSemesters ? (
        <GlassCard>
          <p className="text-[13px] text-[var(--vision-text-muted)]">Loading semester data...</p>
        </GlassCard>
      ) : !activeSemester ? (
        <GlassCard className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">No active semester</h2>
            <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
              Create and activate a semester in Settings to start generating lectures and tracking attendance.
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
              No subjects exist in <strong>{activeSemester.name}</strong> yet. Add subjects and your weekly timetable in Settings.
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
          {/* Overall attendance summary */}
          <GlassCard>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <div className="text-[12px] font-semibold tracking-[0.04em] text-[var(--vision-text-muted)] uppercase">
                  Overall Semester Standing
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-3">
                  <span
                    className={`vision-tabular text-[34px] font-bold ${
                      overallStats.held === 0
                        ? 'text-[var(--vision-text)]'
                        : overallStats.health === 'below'
                          ? 'text-[var(--vision-error)]'
                          : overallStats.health === 'at_risk'
                            ? 'text-[var(--vision-secondary)]'
                            : 'text-[var(--vision-primary)]'
                    }`}
                    style={{ fontFamily: 'var(--vision-font-display)' }}
                  >
                    {overallStats.held === 0 ? '—' : `${overallStats.currentPct.toFixed(1)}%`}
                  </span>
                  <Badge
                    tone={
                      overallStats.held === 0
                        ? 'neutral'
                        : overallStats.health === 'below'
                          ? 'error'
                          : overallStats.health === 'at_risk'
                            ? 'secondary'
                            : 'primary'
                    }
                    icon={overallStats.held === 0 ? 'schedule' : 'verified'}
                  >
                    {overallStats.held === 0
                      ? 'No lectures marked yet'
                      : overallStats.health === 'below'
                        ? `Below ${defaultTarget}% baseline`
                        : overallStats.health === 'at_risk'
                          ? `Near ${defaultTarget}% baseline`
                          : `Above ${defaultTarget}% baseline`}
                  </Badge>
                </div>
                <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
                  Only Present and Absent count as held. Cancelled and Pending lectures are excluded from the denominator.
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                <GlassRow className="min-w-[68px] px-2 py-2.5 text-center">
                  <div className="vision-tabular text-[17px] font-bold text-[var(--vision-primary)]">
                    {overallStats.attended}
                  </div>
                  <div className="text-[11px] text-[var(--vision-text-muted)]">Attended</div>
                </GlassRow>
                <GlassRow className="min-w-[68px] px-2 py-2.5 text-center">
                  <div className="vision-tabular text-[17px] font-bold text-[var(--vision-error)]">
                    {overallStats.absent}
                  </div>
                  <div className="text-[11px] text-[var(--vision-text-muted)]">Missed</div>
                </GlassRow>
                <GlassRow className="min-w-[68px] px-2 py-2.5 text-center">
                  <div className="vision-tabular text-[17px] font-bold text-[var(--vision-text-secondary)]">
                    {overallStats.cancelled}
                  </div>
                  <div className="text-[11px] text-[var(--vision-text-muted)]">Cancelled</div>
                </GlassRow>
                <GlassRow className="min-w-[68px] px-2 py-2.5 text-center">
                  <div className="vision-tabular text-[17px] font-bold text-[var(--vision-tertiary)]">
                    {overallStats.pending}
                  </div>
                  <div className="text-[11px] text-[var(--vision-text-muted)]">Pending</div>
                </GlassRow>
              </div>
            </div>
            <div className="mt-4">
              <ProgressBar
                value={overallStats.held === 0 ? 0 : overallStats.currentPct}
                target={defaultTarget}
                tone={
                  overallStats.health === 'below'
                    ? 'error'
                    : overallStats.health === 'at_risk'
                      ? 'secondary'
                      : 'primary'
                }
                label={`Overall attendance ${overallStats.currentPct}%`}
                heightClass="h-2.5"
              />
            </div>
          </GlassCard>

          {/* Subject filter pills */}
          <div
            className="vision-no-scrollbar flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="Filter by subject"
          >
            <Button
              size="sm"
              variant={selectedSubjectId === 'all' ? 'primary' : 'secondary'}
              onClick={() => setSelectedSubjectId('all')}
            >
              All subjects
            </Button>
            {subjects.map((subject) => (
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
              const badgeLabel =
                stats.held === 0
                  ? 'No data'
                  : stats.health === 'safe'
                    ? 'Safe'
                    : stats.health === 'at_risk'
                      ? 'At risk'
                      : `Below ${stats.targetPct}%`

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
                          {subject.code} · Target {stats.targetPct}%
                        </span>
                      </div>
                      <h2 className="mt-1 truncate text-[16px] font-bold text-[var(--vision-text)]">
                        {subject.name}
                      </h2>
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

                  <div className="grid grid-cols-4 gap-2 text-center">
                    <GlassRow className="px-2 py-2">
                      <div className="vision-tabular text-[14px] font-bold text-[var(--vision-text)]">
                        {stats.held}
                      </div>
                      <div className="text-[11px] text-[var(--vision-text-muted)]">Held</div>
                    </GlassRow>
                    <GlassRow className="px-2 py-2">
                      <div className="vision-tabular text-[14px] font-bold text-[var(--vision-primary)]">
                        {stats.attended}
                      </div>
                      <div className="text-[11px] text-[var(--vision-text-muted)]">Attended</div>
                    </GlassRow>
                    <GlassRow className="px-2 py-2">
                      <div className="vision-tabular text-[14px] font-bold text-[var(--vision-error)]">
                        {stats.absent}
                      </div>
                      <div className="text-[11px] text-[var(--vision-text-muted)]">Missed</div>
                    </GlassRow>
                    <GlassRow className="px-2 py-2">
                      <div className="vision-tabular text-[14px] font-bold text-[var(--vision-tertiary)]">
                        {stats.pending}
                      </div>
                      <div className="text-[11px] text-[var(--vision-text-muted)]">Pending</div>
                    </GlassRow>
                  </div>

                  <div className="flex flex-col gap-1 border-t border-[var(--vision-glass-border-subtle)] pt-2.5 text-[12px]">
                    {stats.held === 0 ? (
                      <span className="text-[var(--vision-text-muted)]">
                        Mark your first lecture to see safe-absence and recovery guidance.
                      </span>
                    ) : stats.recoveryCount === null ? (
                      <span className="font-medium text-[var(--vision-error)]">
                        Target of {stats.targetPct}% cannot be reached after an absence.
                      </span>
                    ) : !stats.canReachTarget ? (
                      <span className="font-medium text-[var(--vision-error)]">
                        Warning: even attending all {stats.pending} remaining planned lectures cannot reach {stats.targetPct}%.
                      </span>
                    ) : stats.recoveryCount > 0 ? (
                      <span className="font-medium text-[var(--vision-error)]">
                        Attend the next {stats.recoveryCount} consecutive {stats.recoveryCount === 1 ? 'lecture' : 'lectures'} to recover to {stats.targetPct}%.
                      </span>
                    ) : stats.targetPct === 0 ? (
                      <span className="text-[var(--vision-text-secondary)]">
                        No minimum attendance requirement configured (0%).
                      </span>
                    ) : stats.safeBunks > 0 ? (
                      <span className="text-[var(--vision-text-secondary)]">
                        Safe to miss up to {stats.safeBunks} additional {stats.safeBunks === 1 ? 'lecture' : 'lectures'} right now.
                      </span>
                    ) : (
                      <span className="text-[var(--vision-secondary)]">
                        No safe additional absences available above {stats.targetPct}%.
                      </span>
                    )}
                    <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                      {stats.held + stats.pending === 0
                        ? 'No held or planned lectures yet.'
                        : `End-of-semester ceiling (if all ${stats.pending} pending attended): ${stats.projectedEndPct.toFixed(1)}%`}
                    </span>
                  </div>
                </GlassCard>
              )
            })}
          </div>

          {/* Lecture history grouped by local date */}
          <GlassCard>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[18px] font-bold text-[var(--vision-text)]">Lecture History</h2>
              <span className="vision-tabular text-[12px] text-[var(--vision-text-muted)]">
                {lectures.length} total records
              </span>
            </div>

            {loadingSemesterData || loadingLectures ? (
              <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
                Loading lectures...
              </GlassRow>
            ) : timetableEntries.length === 0 && lectures.length === 0 ? (
              <GlassRow className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[13px] text-[var(--vision-text-muted)]">
                  Add your weekly timetable slots in Settings to generate planned lectures, or add an Extra Lecture above.
                </span>
                <Link to="/settings">
                  <Button variant="secondary" size="sm" icon="edit_calendar">
                    Configure Timetable
                  </Button>
                </Link>
              </GlassRow>
            ) : groupedHistory.length === 0 ? (
              <GlassRow className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[13px] text-[var(--vision-text-muted)]">
                  No lectures found for this selection yet. Generate planned lectures from your timetable to begin marking attendance.
                </span>
                {canSync && (
                  <Button
                    variant="primary"
                    size="sm"
                    icon="sync"
                    disabled={syncing}
                    onClick={handleSyncLectures}
                  >
                    {syncing ? 'Generating...' : 'Generate Lectures'}
                  </Button>
                )}
              </GlassRow>
            ) : (
              <div className="flex flex-col gap-5">
                {groupedHistory.map(([date, group]) => (
                  <div key={date} className="flex flex-col gap-2">
                    <h3 className="vision-tabular text-[12px] font-semibold tracking-[0.04em] text-[var(--vision-text-muted)] uppercase">
                      {group.displayDate}
                    </h3>
                    <div className="flex flex-col gap-2">
                      {group.lectures.map((lec) => {
                        const subject = subjectsById.get(lec.subject_id)
                        const meta = STATUS_META[lec.status]
                        const busy = updatingLectureId === lec.id

                        return (
                          <GlassRow
                            key={lec.id}
                            className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {lec.start_time && (
                                  <span className="vision-tabular text-[12px] font-semibold text-[var(--vision-text-secondary)]">
                                    {lec.start_time}
                                    {lec.end_time ? `–${lec.end_time}` : ''}
                                  </span>
                                )}
                                <span className="text-[14px] font-semibold text-[var(--vision-text)]">
                                  {subject?.code ?? 'SUBJ'} · {subject?.name ?? 'Unknown subject'}
                                </span>
                                {lec.is_extra && (
                                  <Badge tone="tertiary" icon="add">
                                    Extra
                                  </Badge>
                                )}
                                <Badge tone={meta.tone} icon={meta.icon}>
                                  {meta.label}
                                </Badge>
                              </div>
                              {lec.notes && (
                                <p className="mt-1 text-[12px] text-[var(--vision-text-muted)]">
                                  {lec.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                              <Button
                                size="sm"
                                variant={lec.status === 'present' ? 'primary' : 'secondary'}
                                disabled={busy}
                                onClick={() => handleStatusChange(lec.id, 'present')}
                                aria-label={`Mark ${subject?.code} on ${date} present`}
                              >
                                P
                              </Button>
                              <Button
                                size="sm"
                                variant={lec.status === 'absent' ? 'destructive' : 'secondary'}
                                disabled={busy}
                                onClick={() => handleStatusChange(lec.id, 'absent')}
                                aria-label={`Mark ${subject?.code} on ${date} absent`}
                              >
                                A
                              </Button>
                              <Button
                                size="sm"
                                variant={lec.status === 'cancelled' ? 'secondary' : 'quiet'}
                                disabled={busy}
                                onClick={() => handleStatusChange(lec.id, 'cancelled')}
                                aria-label={`Mark ${subject?.code} on ${date} cancelled`}
                              >
                                C
                              </Button>
                              <Button
                                size="sm"
                                variant={lec.status === 'pending' ? 'secondary' : 'quiet'}
                                disabled={busy}
                                onClick={() => handleStatusChange(lec.id, 'pending')}
                                aria-label={`Reset ${subject?.code} on ${date} to pending`}
                              >
                                Reset
                              </Button>
                              <Button
                                size="sm"
                                variant="quiet"
                                icon="edit_note"
                                onClick={() => {
                                  setNoteError(null)
                                  setNoteDraft(lec.notes ?? '')
                                  setNoteTarget(lec)
                                }}
                                aria-label="Edit lecture note"
                                className="px-2"
                              />
                              {lec.is_extra && (
                                <Button
                                  size="sm"
                                  variant="quiet"
                                  icon="delete"
                                  onClick={() => {
                                    setDeleteError(null)
                                    setDeleteTarget(lec)
                                  }}
                                  aria-label="Delete extra lecture"
                                  className="px-2 text-[var(--vision-error)] hover:bg-[var(--vision-error-soft)] hover:text-[var(--vision-error)]"
                                />
                              )}
                            </div>
                          </GlassRow>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </>
      )}

      {/* Add Extra Lecture Modal */}
      <Modal
        open={extraModalOpen}
        onClose={() => !savingExtra && setExtraModalOpen(false)}
        title="Add Extra Lecture"
        description="Unscheduled classes count separately toward attendance totals (timetable link stays empty)."
        footer={
          <>
            <Button variant="quiet" disabled={savingExtra} onClick={() => setExtraModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="extra-lecture-form"
              variant="primary"
              icon="add_circle"
              disabled={savingExtra}
            >
              {savingExtra ? 'Saving...' : 'Add extra lecture'}
            </Button>
          </>
        }
      >
        <form id="extra-lecture-form" onSubmit={handleSaveExtra} noValidate className="flex flex-col gap-4">
          <Select
            label="Subject"
            value={extraSubjectId}
            onChange={(e) => setExtraSubjectId(e.target.value)}
            disabled={savingExtra}
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </Select>
          <Input
            label="Date"
            type="date"
            value={extraDate}
            onChange={(e) => setExtraDate(e.target.value)}
            disabled={savingExtra}
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Start time (optional)"
              type="time"
              value={extraStartTime}
              onChange={(e) => setExtraStartTime(e.target.value)}
              disabled={savingExtra}
            />
            <Input
              label="End time (optional)"
              type="time"
              value={extraEndTime}
              onChange={(e) => setExtraEndTime(e.target.value)}
              disabled={savingExtra}
            />
          </div>
          <Select
            label="Attendance status"
            value={extraStatus}
            onChange={(e) => setExtraStatus(e.target.value as LectureStatus)}
            disabled={savingExtra}
          >
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="pending">Pending</option>
          </Select>
          <Textarea
            label="Notes (optional)"
            placeholder="e.g., Makeup session for cancelled Thursday slot"
            value={extraNotes}
            onChange={(e) => setExtraNotes(e.target.value)}
            disabled={savingExtra}
          />
          {extraError && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
            >
              {extraError}
            </div>
          )}
        </form>
      </Modal>

      {/* Mark Day Off Modal */}
      <Modal
        open={dayOffModalOpen}
        onClose={() => !savingDayOff && setDayOffModalOpen(false)}
        title="Mark Day Off / Holiday"
        description="Adds a holiday record and cancels only scheduled pending lectures on that date. Marked attendance and extra classes stay untouched."
        footer={
          <>
            <Button variant="quiet" disabled={savingDayOff} onClick={() => setDayOffModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="day-off-form"
              variant="primary"
              icon="event_busy"
              disabled={savingDayOff}
            >
              {savingDayOff ? 'Saving...' : 'Mark day off'}
            </Button>
          </>
        }
      >
        <form id="day-off-form" onSubmit={handleSaveDayOff} noValidate className="flex flex-col gap-4">
          <Input
            label="Date"
            type="date"
            value={dayOffDate}
            onChange={(e) => setDayOffDate(e.target.value)}
            disabled={savingDayOff}
            required
          />
          <Input
            label="Reason / Title"
            placeholder="e.g., Department symposium"
            value={dayOffTitle}
            onChange={(e) => setDayOffTitle(e.target.value)}
            disabled={savingDayOff}
            required
          />
          <Select
            label="Category"
            value={dayOffType}
            onChange={(e) => setDayOffType(e.target.value as HolidayType)}
            disabled={savingDayOff}
          >
            <option value="day_off">One-off day off</option>
            <option value="college">College holiday</option>
            <option value="public">Public holiday</option>
            <option value="personal">Personal non-teaching day</option>
          </Select>
          {dayOffError && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
            >
              {dayOffError}
            </div>
          )}
        </form>
      </Modal>

      {/* Edit Lecture Note Modal */}
      <Modal
        open={Boolean(noteTarget)}
        onClose={() => !savingNote && setNoteTarget(null)}
        title="Lecture Note"
        description={
          noteTarget
            ? `${subjectsById.get(noteTarget.subject_id)?.code ?? ''} · ${formatLocalDateDisplay(noteTarget.lecture_date)}`
            : undefined
        }
        footer={
          <>
            <Button variant="quiet" disabled={savingNote} onClick={() => setNoteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="lecture-note-form"
              variant="primary"
              icon="save"
              disabled={savingNote}
            >
              {savingNote ? 'Saving...' : 'Save note'}
            </Button>
          </>
        }
      >
        <form id="lecture-note-form" onSubmit={handleSaveNote} className="flex flex-col gap-3">
          <Textarea
            label="Note"
            placeholder="Topic covered, reason for absence, etc."
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            disabled={savingNote}
          />
          {noteError && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
            >
              {noteError}
            </div>
          )}
        </form>
      </Modal>

      {/* Delete Extra Lecture Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deletingLecture && setDeleteTarget(null)}
        title="Delete Extra Lecture?"
        description="This permanently removes the unscheduled lecture record."
        footer={
          <>
            <Button variant="quiet" disabled={deletingLecture} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              icon="delete"
              disabled={deletingLecture}
              onClick={handleDeleteLecture}
            >
              {deletingLecture ? 'Deleting...' : 'Delete lecture'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
            Remove the extra lecture for{' '}
            <strong>{deleteTarget ? subjectsById.get(deleteTarget.subject_id)?.code : ''}</strong> on{' '}
            <strong>{deleteTarget ? formatLocalDateDisplay(deleteTarget.lecture_date) : ''}</strong>?
          </p>
          {deleteError && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
            >
              {deleteError}
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
