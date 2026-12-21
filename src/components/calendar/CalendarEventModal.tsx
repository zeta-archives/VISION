import { useEffect, useState, type FormEvent } from 'react'
import {
  SUBJECT_COLOR_PRESETS,
  type CalendarEvent,
  type CalendarEventInput,
  type ServiceResult,
} from '../../types/academic'
import { getTodayLocalISO } from '../../utils/lectureGenerator'
import { Button, Input, Modal, Select, Textarea } from '../ui'

const EVENT_CATEGORY_PRESETS = [
  { value: 'event', label: 'Event' },
  { value: 'exam', label: 'Exam' },
  { value: 'personal', label: 'Personal' },
  { value: 'reminder', label: 'Reminder' },
  { value: 'deadline', label: 'Deadline' },
] as const

type CalendarEventModalProps = {
  open: boolean
  onClose: () => void
  defaultDate: string
  editingEvent: CalendarEvent | null
  onCreateEvent: (
    input: Omit<CalendarEventInput, 'semester_id'>,
  ) => Promise<ServiceResult<CalendarEvent>>
  onUpdateEvent: (
    eventId: string,
    input: Omit<CalendarEventInput, 'semester_id'>,
  ) => Promise<ServiceResult<CalendarEvent>>
}

export function CalendarEventModal({
  open,
  onClose,
  defaultDate,
  editingEvent,
  onCreateEvent,
  onUpdateEvent,
}: CalendarEventModalProps) {
  const isEditing = Boolean(editingEvent)

  const [title, setTitle] = useState('')
  const [eventDate, setEventDate] = useState(defaultDate)
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [category, setCategory] = useState('event')
  const [color, setColor] = useState<string>('')
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setFormError(null)
    if (editingEvent) {
      setTitle(editingEvent.title)
      setEventDate(editingEvent.event_date)
      setStartTime(editingEvent.start_time ?? '')
      setEndTime(editingEvent.end_time ?? '')
      setCategory(editingEvent.category || 'event')
      setColor(editingEvent.color ?? '')
      setDescription(editingEvent.description ?? '')
      return
    }
    setTitle('')
    setEventDate(defaultDate || getTodayLocalISO())
    setStartTime('')
    setEndTime('')
    setCategory('event')
    setColor('')
    setDescription('')
  }, [open, editingEvent, defaultDate])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (!title.trim()) {
      setFormError('Enter an event title.')
      return
    }
    if (!eventDate.trim()) {
      setFormError('Select an event date.')
      return
    }

    const cleanStart = startTime.trim() || null
    const cleanEnd = endTime.trim() || null
    if (cleanStart && cleanEnd && cleanEnd <= cleanStart) {
      setFormError('End time must be after start time.')
      return
    }

    setSaving(true)
    const payload: Omit<CalendarEventInput, 'semester_id'> = {
      title: title.trim(),
      event_date: eventDate.trim(),
      start_time: cleanStart,
      end_time: cleanEnd,
      category: category.trim() || 'event',
      color: color.trim() || null,
      description: description.trim() || null,
      is_completed: editingEvent?.is_completed ?? false,
    }
    const result = editingEvent
      ? await onUpdateEvent(editingEvent.id, payload)
      : await onCreateEvent(payload)
    setSaving(false)

    if (result.error) {
      setFormError(result.error)
      return
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={isEditing ? 'Edit Calendar Event' : 'Add Calendar Event'}
      description="Custom events are saved to your active semester and appear across Month, Week, and Agenda views."
      footer={
        <>
          <Button variant="quiet" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="calendar-event-form"
            variant="primary"
            icon="check"
            disabled={saving}
          >
            {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Add event'}
          </Button>
        </>
      }
    >
      <form
        id="calendar-event-form"
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        <Input
          label="Event title"
          placeholder="e.g., Guest Seminar: Distributed Systems"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={saving}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Date"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            disabled={saving}
            required
          />
          <Select
            label="Sub-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={saving}
          >
            {EVENT_CATEGORY_PRESETS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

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

        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-semibold text-[var(--vision-text-secondary)]">
            Accent color (optional)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setColor('')}
              aria-pressed={color === ''}
              className={`vision-focus-ring cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                color === ''
                  ? 'border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)] text-[var(--vision-primary)]'
                  : 'border-[var(--vision-glass-border)] text-[var(--vision-text-muted)]'
              }`}
            >
              Default
            </button>
            {SUBJECT_COLOR_PRESETS.map((hex) => {
              const selected = color.toLowerCase() === hex.toLowerCase()
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Select color ${hex}`}
                  aria-pressed={selected}
                  className={`vision-focus-ring h-6 w-6 cursor-pointer rounded-full border-2 transition-transform ${
                    selected
                      ? 'scale-110 border-[var(--vision-text)]'
                      : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              )
            })}
          </div>
        </div>

        <Textarea
          label="Description (optional)"
          placeholder="Room, notes, or details"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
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
