import { useState } from 'react'
import { normalizeTimeToHHMM } from '../../services/timetable'
import type { Holiday, Lecture, LectureStatus, ServiceResult, Subject } from '../../types/academic'
import { Badge, Button, GlassRow, Modal } from '../ui'

type QuickMarkModalProps = {
  open: boolean
  onClose: () => void
  todayLectures: Lecture[]
  todayHoliday: Holiday | null
  subjectsById: Map<string, Subject>
  needsSyncToday: boolean
  syncing: boolean
  onSyncLectures: () => Promise<void>
  onUpdateStatus: (lectureId: string, status: LectureStatus) => Promise<ServiceResult<Lecture>>
}

export function QuickMarkModal({
  open,
  onClose,
  todayLectures,
  todayHoliday,
  subjectsById,
  needsSyncToday,
  syncing,
  onSyncLectures,
  onUpdateStatus,
}: QuickMarkModalProps) {
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleMark = async (lectureId: string, status: LectureStatus) => {
    setError(null)
    setBusyId(lectureId)
    const result = await onUpdateStatus(lectureId, status)
    setBusyId(null)
    if (result.error) {
      setError(`Could not update attendance: ${result.error}`)
    }
  }

  const allMarked =
    todayLectures.length > 0 && todayLectures.every((lec) => lec.status !== 'pending')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Mark Today's Lectures"
      description="Update attendance for today's classes directly."
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        {error && (
          <div
            role="alert"
            className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
          >
            {error}
          </div>
        )}

        {todayHoliday && todayLectures.length === 0 ? (
          <GlassRow className="text-[13px] text-[var(--vision-text-secondary)]">
            Today is marked as a holiday: <strong>{todayHoliday.title}</strong>. No regular lectures scheduled.
          </GlassRow>
        ) : needsSyncToday && todayLectures.length === 0 ? (
          <GlassRow className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[13px] text-[var(--vision-text-secondary)]">
              You have timetable slots for today, but scheduled lectures haven&apos;t been generated yet.
            </span>
            <Button
              variant="primary"
              size="sm"
              icon="sync"
              disabled={syncing}
              onClick={onSyncLectures}
            >
              {syncing ? 'Syncing...' : 'Sync lectures'}
            </Button>
          </GlassRow>
        ) : todayLectures.length === 0 ? (
          <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
            No lectures scheduled for today.
          </GlassRow>
        ) : (
          <>
            {allMarked && (
              <div className="vision-glass-row border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)] px-3.5 py-2 text-[12px] text-[var(--vision-text)]">
                All of today&apos;s lectures are marked. You can still adjust any entry below.
              </div>
            )}

            {todayLectures.map((lec) => {
              const subject = subjectsById.get(lec.subject_id)
              const busy = busyId === lec.id
              const startLabel = lec.start_time ? normalizeTimeToHHMM(lec.start_time) : null
              const endLabel = lec.end_time ? normalizeTimeToHHMM(lec.end_time) : null

              return (
                <GlassRow
                  key={lec.id}
                  className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold leading-snug text-[var(--vision-text)] break-words">
                        {subject?.code ?? 'SUBJ'} · {subject?.name ?? 'Unknown subject'}
                      </span>
                      {lec.is_extra && <Badge tone="tertiary">Extra</Badge>}
                    </div>
                    <div className="vision-tabular mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
                      {startLabel ? `${startLabel}${endLabel ? `–${endLabel}` : ''}` : 'No time set'}
                      {subject?.room ? ` · ${subject.room}` : ''}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant={lec.status === 'present' ? 'primary' : 'secondary'}
                      disabled={busy}
                      onClick={() => handleMark(lec.id, 'present')}
                    >
                      P
                    </Button>
                    <Button
                      size="sm"
                      variant={lec.status === 'absent' ? 'destructive' : 'secondary'}
                      disabled={busy}
                      onClick={() => handleMark(lec.id, 'absent')}
                    >
                      A
                    </Button>
                    <Button
                      size="sm"
                      variant={lec.status === 'cancelled' ? 'secondary' : 'quiet'}
                      disabled={busy}
                      onClick={() => handleMark(lec.id, 'cancelled')}
                    >
                      C
                    </Button>
                    {lec.status !== 'pending' && (
                      <Button
                        size="sm"
                        variant="quiet"
                        disabled={busy}
                        onClick={() => handleMark(lec.id, 'pending')}
                      >
                        Reset
                      </Button>
                    )}
                  </div>
                </GlassRow>
              )
            })}
          </>
        )}
      </div>
    </Modal>
  )
}
