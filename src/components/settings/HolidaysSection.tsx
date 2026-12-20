import { useState, type FormEvent } from 'react'
import { useAcademic } from '../../contexts/AcademicContext'
import type { Holiday, HolidayType } from '../../types/academic'
import { Badge, Button, GlassCard, GlassRow, Input, Modal, Select } from '../ui'

const HOLIDAY_TYPE_LABELS: Record<HolidayType, string> = {
  public: 'Public holiday',
  college: 'College holiday',
  personal: 'Personal',
  day_off: 'Day off',
}

type HolidayFormState = {
  holiday_date: string
  title: string
  type: HolidayType
}

export function HolidaysSection() {
  const {
    activeSemester,
    holidays,
    loadingSemesterData,
    sectionErrors,
    createHoliday,
    updateHoliday,
    deleteHoliday,
  } = useAcademic()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null)
  const [form, setForm] = useState<HolidayFormState>({
    holiday_date: '',
    title: '',
    type: 'college',
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<Holiday | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const openCreate = () => {
    setEditingHoliday(null)
    setForm({ holiday_date: '', title: '', type: 'college' })
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (hol: Holiday) => {
    setEditingHoliday(hol)
    setForm({
      holiday_date: hol.holiday_date,
      title: hol.title,
      type: hol.type,
    })
    setFormError(null)
    setModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (!form.holiday_date) {
      setFormError('Select a date.')
      return
    }
    if (!form.title.trim()) {
      setFormError('Enter a holiday title or reason.')
      return
    }

    setSaving(true)
    const result = editingHoliday
      ? await updateHoliday(editingHoliday.id, form)
      : await createHoliday(form)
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
    const result = await deleteHoliday(deleteTarget.id)
    setDeleting(false)
    if (result.error) {
      setDeleteError(result.error)
      return
    }
    setDeleteTarget(null)
  }

  return (
    <GlassCard>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
            Holidays &amp; Non-Teaching Days
          </h2>
          <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
            One entry per date per semester. Holidays exclude future scheduled classes without erasing past records.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon="add"
          disabled={!activeSemester}
          onClick={openCreate}
        >
          Add Holiday
        </Button>
      </div>

      {sectionErrors.holidays && (
        <div
          role="alert"
          className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
        >
          Could not load holidays: {sectionErrors.holidays}
        </div>
      )}

      {!activeSemester ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Create and activate a semester above before adding holidays.
        </GlassRow>
      ) : loadingSemesterData ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Loading holidays...
        </GlassRow>
      ) : holidays.length === 0 ? (
        <GlassRow className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[13px] text-[var(--vision-text-muted)]">
            No holidays or non-teaching days added yet.
          </span>
          <Button variant="secondary" size="sm" icon="add" onClick={openCreate}>
            Add first holiday
          </Button>
        </GlassRow>
      ) : (
        <div className="flex flex-col gap-2">
          {holidays.map((hol) => (
            <GlassRow
              key={hol.id}
              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold text-[var(--vision-text)]">
                  {hol.title}
                </div>
                <div className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                  {hol.holiday_date}
                </div>
              </div>
              <div className="flex items-center gap-1 sm:shrink-0">
                <Badge tone="neutral" className="mr-1">
                  {HOLIDAY_TYPE_LABELS[hol.type]}
                </Badge>
                <Button
                  variant="quiet"
                  size="sm"
                  icon="edit"
                  onClick={() => openEdit(hol)}
                  aria-label={`Edit ${hol.title}`}
                  className="px-2"
                />
                <Button
                  variant="quiet"
                  size="sm"
                  icon="delete"
                  onClick={() => {
                    setDeleteError(null)
                    setDeleteTarget(hol)
                  }}
                  aria-label={`Delete ${hol.title}`}
                  className="px-2 text-[var(--vision-error)] hover:bg-[var(--vision-error-soft)] hover:text-[var(--vision-error)]"
                />
              </div>
            </GlassRow>
          ))}
        </div>
      )}

      {/* Add / Edit Holiday Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingHoliday ? 'Edit Holiday' : 'Add Holiday / Day Off'}
        description="Only one holiday or non-teaching day can be stored per date in a semester."
        footer={
          <>
            <Button variant="quiet" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="holiday-form"
              variant="primary"
              icon="check"
              disabled={saving}
            >
              {saving ? 'Saving...' : editingHoliday ? 'Save changes' : 'Add holiday'}
            </Button>
          </>
        }
      >
        <form id="holiday-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="Date"
            type="date"
            value={form.holiday_date}
            onChange={(e) => setForm((f) => ({ ...f, holiday_date: e.target.value }))}
            disabled={saving}
            required
          />
          <Input
            label="Title / Reason"
            placeholder="e.g., Republic Day"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            disabled={saving}
            required
          />
          <Select
            label="Category"
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as HolidayType }))}
            disabled={saving}
          >
            <option value="public">Public holiday</option>
            <option value="college">College holiday</option>
            <option value="personal">Personal non-teaching day</option>
            <option value="day_off">One-off day off</option>
          </Select>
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

      {/* Delete Holiday Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Holiday?"
        description="Remove this non-teaching day from the active semester."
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
              {deleting ? 'Deleting...' : 'Delete holiday'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
            Remove <strong>{deleteTarget?.title}</strong> ({deleteTarget?.holiday_date}) from <strong>{activeSemester?.name}</strong>?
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
