import { useState, type FormEvent } from 'react'
import { useAcademic } from '../../contexts/AcademicContext'
import { normalizeTimeToHHMM } from '../../services/timetable'
import type { DayOfWeek, TimetableEntry } from '../../types/academic'
import { Button, GlassCard, GlassRow, Input, Modal, Select } from '../ui'

const DAY_NAMES: Record<DayOfWeek, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
}

const DAY_SHORT: Record<DayOfWeek, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
}

const DAYS: DayOfWeek[] = [1, 2, 3, 4, 5]

type SlotFormState = {
  day_of_week: DayOfWeek
  subject_id: string
  start_time: string
  end_time: string
  room: string
}

export function TimetableSection() {
  const {
    activeSemester,
    subjects,
    timetableEntries,
    loadingSemesterData,
    sectionErrors,
    createTimetableEntry,
    updateTimetableEntry,
    deleteTimetableEntry,
  } = useAcademic()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TimetableEntry | null>(null)
  const [form, setForm] = useState<SlotFormState>({
    day_of_week: 1,
    subject_id: '',
    start_time: '09:00',
    end_time: '10:00',
    room: '',
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<TimetableEntry | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const getSubject = (id: string) => subjects.find((s) => s.id === id)

  const openCreate = (day: DayOfWeek = 1) => {
    setEditingEntry(null)
    setForm({
      day_of_week: day,
      subject_id: subjects[0]?.id ?? '',
      start_time: '09:00',
      end_time: '10:00',
      room: subjects[0]?.room ?? '',
    })
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (entry: TimetableEntry) => {
    setEditingEntry(entry)
    setForm({
      day_of_week: entry.day_of_week,
      subject_id: entry.subject_id,
      start_time: normalizeTimeToHHMM(entry.start_time),
      end_time: normalizeTimeToHHMM(entry.end_time),
      room: entry.room ?? '',
    })
    setFormError(null)
    setModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    const start = normalizeTimeToHHMM(form.start_time)
    const end = normalizeTimeToHHMM(form.end_time)
    const hhmm = /^([01]\d|2[0-3]):[0-5]\d$/

    if (!form.subject_id) {
      setFormError('Select a subject for this slot.')
      return
    }
    if (!hhmm.test(start) || !hhmm.test(end)) {
      setFormError('Enter valid 24-hour start and end times (HH:MM).')
      return
    }
    if (end <= start) {
      setFormError('End time must be after start time.')
      return
    }

    setSaving(true)
    const payload = {
      day_of_week: form.day_of_week,
      subject_id: form.subject_id,
      start_time: start,
      end_time: end,
      room: form.room.trim() || null,
    }
    const result = editingEntry
      ? await updateTimetableEntry(editingEntry.id, payload)
      : await createTimetableEntry(payload)
    setSaving(false)

    if (result.error) {
      setFormError(result.error)
      return
    }

    setModalOpen(false)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteError(null)
    setDeleting(true)
    const result = await deleteTimetableEntry(deleteTarget.id)
    setDeleting(false)
    if (result.error) {
      setDeleteError(result.error)
      return
    }
    setDeleteTarget(null)
  }

  const canAddSlot = Boolean(activeSemester) && subjects.length > 0

  return (
    <GlassCard>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--vision-text)]">Weekly Timetable</h2>
          <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
            Recurring Monday–Friday class slots. Multiple lectures of the same subject on one day are supported.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon="add"
          disabled={!canAddSlot}
          onClick={() => openCreate(1)}
        >
          Add Slot
        </Button>
      </div>

      {sectionErrors.timetable && (
        <div
          role="alert"
          className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
        >
          Could not load timetable: {sectionErrors.timetable}
        </div>
      )}

      {!activeSemester ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Create and activate a semester before configuring your weekly timetable.
        </GlassRow>
      ) : loadingSemesterData ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Loading timetable...
        </GlassRow>
      ) : subjects.length === 0 ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Add at least one subject to this semester before adding weekly timetable slots.
        </GlassRow>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {DAYS.map((day) => {
            const slots = timetableEntries
              .filter((s) => s.day_of_week === day)
              .sort((a, b) => a.start_time.localeCompare(b.start_time))

            return (
              <GlassRow key={day} className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold tracking-[0.04em] text-[var(--vision-text-secondary)] uppercase">
                    {DAY_SHORT[day]}
                  </span>
                  <button
                    type="button"
                    onClick={() => openCreate(day)}
                    aria-label={`Add slot on ${DAY_NAMES[day]}`}
                    className="vision-focus-ring inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[var(--vision-text-muted)] transition-colors hover:bg-[var(--vision-glass-row-hover)] hover:text-[var(--vision-primary)]"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      add
                    </span>
                  </button>
                </div>

                {slots.length === 0 ? (
                  <p className="py-2 text-[11px] text-[var(--vision-text-muted)]">No classes</p>
                ) : (
                  slots.map((slot) => {
                    const subject = getSubject(slot.subject_id)
                    return (
                      <div
                        key={slot.id}
                        className="group rounded-[10px] border border-[var(--vision-glass-border-subtle)] bg-[var(--vision-surface-lowest)]/35 px-2.5 py-2"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <div className="min-w-0">
                            <div
                              className="vision-tabular truncate text-[11px] font-semibold"
                              style={{ color: subject?.color ?? 'var(--vision-primary)' }}
                            >
                              {subject?.code ?? 'SUBJ'}
                            </div>
                            <div className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                              {normalizeTimeToHHMM(slot.start_time)}–{normalizeTimeToHHMM(slot.end_time)}
                            </div>
                            {slot.room && (
                              <div className="truncate text-[10px] text-[var(--vision-text-muted)]">
                                {slot.room}
                              </div>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => openEdit(slot)}
                              aria-label={`Edit ${subject?.code ?? 'slot'} on ${DAY_NAMES[day]}`}
                              className="vision-focus-ring inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--vision-text-muted)] hover:text-[var(--vision-text)]"
                            >
                              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                edit
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null)
                                setDeleteTarget(slot)
                              }}
                              aria-label={`Delete ${subject?.code ?? 'slot'} on ${DAY_NAMES[day]}`}
                              className="vision-focus-ring inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[var(--vision-text-muted)] hover:text-[var(--vision-error)]"
                            >
                              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                delete
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </GlassRow>
            )
          })}
        </div>
      )}

      {/* Add / Edit Slot Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingEntry ? 'Edit Timetable Slot' : 'Add Timetable Slot'}
        description="Recurring rules only affect future planned lectures once lecture generation runs."
        footer={
          <>
            <Button variant="quiet" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="timetable-form"
              variant="primary"
              icon="check"
              disabled={saving}
            >
              {saving ? 'Saving...' : editingEntry ? 'Save changes' : 'Add slot'}
            </Button>
          </>
        }
      >
        <form id="timetable-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Select
            label="Day of week"
            value={String(form.day_of_week)}
            onChange={(e) =>
              setForm((f) => ({ ...f, day_of_week: Number(e.target.value) as DayOfWeek }))
            }
            disabled={saving}
          >
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {DAY_NAMES[d]}
              </option>
            ))}
          </Select>
          <Select
            label="Subject"
            value={form.subject_id}
            onChange={(e) => setForm((f) => ({ ...f, subject_id: e.target.value }))}
            disabled={saving}
          >
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Start time"
              type="time"
              value={form.start_time}
              onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
              disabled={saving}
              required
            />
            <Input
              label="End time"
              type="time"
              value={form.end_time}
              onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))}
              disabled={saving}
              required
            />
          </div>
          <Input
            label="Room (optional)"
            placeholder="e.g., LH-204"
            value={form.room}
            onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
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

      {/* Delete Slot Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Timetable Slot?"
        description="Removing a recurring rule never deletes historical attendance records."
        footer={
          <>
            <Button variant="quiet" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              icon="delete"
              disabled={deleting}
              onClick={handleDelete}
            >
              {deleting ? 'Deleting...' : 'Delete slot'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
            Remove the{' '}
            <strong>
              {deleteTarget ? `${DAY_NAMES[deleteTarget.day_of_week]} ${normalizeTimeToHHMM(deleteTarget.start_time)}–${normalizeTimeToHHMM(deleteTarget.end_time)}` : ''}
            </strong>{' '}
            slot for <strong>{deleteTarget ? getSubject(deleteTarget.subject_id)?.code : ''}</strong>?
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
    </GlassCard>
  )
}
