import { useEffect, useState, type FormEvent } from 'react'
import { normalizeTimeToHHMM } from '../../services/timetable'
import type {
  ExtraLectureInput,
  Lecture,
  LectureStatus,
  ServiceResult,
  Subject,
} from '../../types/academic'
import { getTodayLocalISO } from '../../utils/lectureGenerator'
import { Button, Input, Modal, Select, Textarea } from '../ui'

type ExtraLectureModalProps = {
  open: boolean
  onClose: () => void
  subjects: Subject[]
  onCreateExtraLecture: (
    input: Omit<ExtraLectureInput, 'semester_id'>,
  ) => Promise<ServiceResult<Lecture>>
  onSuccess?: (message: string) => void
}

export function ExtraLectureModal({
  open,
  onClose,
  subjects,
  onCreateExtraLecture,
  onSuccess,
}: ExtraLectureModalProps) {
  const [subjectId, setSubjectId] = useState('')
  const [lectureDate, setLectureDate] = useState(getTodayLocalISO)
  const [startTime, setStartTime] = useState('16:00')
  const [endTime, setEndTime] = useState('17:00')
  const [status, setStatus] = useState<LectureStatus>('present')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setSubjectId(subjects[0]?.id ?? '')
    setLectureDate(getTodayLocalISO())
    setStartTime('16:00')
    setEndTime('17:00')
    setStatus('present')
    setNotes('')
    setFormError(null)
  }, [open, subjects])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (!subjectId) {
      setFormError('Select a subject.')
      return
    }
    if (!lectureDate) {
      setFormError('Select a date.')
      return
    }

    const cleanStart = startTime.trim() ? normalizeTimeToHHMM(startTime) : null
    const cleanEnd = endTime.trim() ? normalizeTimeToHHMM(endTime) : null

    if (cleanStart && cleanEnd && cleanEnd <= cleanStart) {
      setFormError('End time must be after start time.')
      return
    }

    setSaving(true)
    const result = await onCreateExtraLecture({
      subject_id: subjectId,
      lecture_date: lectureDate,
      start_time: cleanStart,
      end_time: cleanEnd,
      status,
      notes: notes.trim() || null,
    })
    setSaving(false)

    if (result.error) {
      setFormError(result.error)
      return
    }

    onSuccess?.('Extra lecture added.')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title="Add Extra Lecture"
      description="Unscheduled classes count toward attendance totals separately from your recurring timetable."
      footer={
        <>
          <Button variant="quiet" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="home-extra-lecture-form"
            variant="primary"
            icon="add_circle"
            disabled={saving || subjects.length === 0}
          >
            {saving ? 'Saving...' : 'Add extra lecture'}
          </Button>
        </>
      }
    >
      <form
        id="home-extra-lecture-form"
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        <Select
          label="Subject"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          disabled={saving}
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
          value={lectureDate}
          onChange={(e) => setLectureDate(e.target.value)}
          disabled={saving}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Start time (optional)"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            disabled={saving}
          />
          <Input
            label="End time (optional)"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            disabled={saving}
          />
        </div>

        <Select
          label="Attendance status"
          value={status}
          onChange={(e) => setStatus(e.target.value as LectureStatus)}
          disabled={saving}
        >
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="pending">Pending</option>
        </Select>

        <Textarea
          label="Notes (optional)"
          placeholder="e.g., Doubt-solving session before mid-sem"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          disabled={saving}
        />

        {formError && (
          <div
            role="alert"
            className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
          >
            {formError}
          </div>
        )}
      </form>
    </Modal>
  )
}
