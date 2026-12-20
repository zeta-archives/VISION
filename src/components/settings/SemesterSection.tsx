import { useState, type FormEvent } from 'react'
import { useAcademic } from '../../contexts/AcademicContext'
import type { Semester } from '../../types/academic'
import { Badge, Button, GlassCard, GlassRow, Icon, Input, Modal } from '../ui'

type SemesterFormState = {
  name: string
  start_date: string
  end_date: string
  mid_sem_start: string
  end_sem_start: string
  is_active: boolean
}

const EMPTY_FORM: SemesterFormState = {
  name: '',
  start_date: '',
  end_date: '',
  mid_sem_start: '',
  end_sem_start: '',
  is_active: true,
}

export function SemesterSection() {
  const {
    semesters,
    activeSemester,
    loadingSemesters,
    sectionErrors,
    createSemester,
    updateSemester,
    setActiveSemester,
    deleteSemester,
  } = useAcademic()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null)
  const [form, setForm] = useState<SemesterFormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [activatingId, setActivatingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<Semester | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const openCreate = () => {
    setEditingSemester(null)
    setForm({ ...EMPTY_FORM, is_active: !activeSemester })
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (sem: Semester) => {
    setEditingSemester(sem)
    setForm({
      name: sem.name,
      start_date: sem.start_date,
      end_date: sem.end_date,
      mid_sem_start: sem.mid_sem_start ?? '',
      end_sem_start: sem.end_sem_start ?? '',
      is_active: sem.is_active,
    })
    setFormError(null)
    setModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (!form.name.trim()) {
      setFormError('Enter a semester name (e.g., Semester 2 (Spring 2027)).')
      return
    }
    if (!form.start_date || !form.end_date) {
      setFormError('Select both start and end dates.')
      return
    }
    if (form.end_date < form.start_date) {
      setFormError('End date cannot be earlier than start date.')
      return
    }

    setSaving(true)
    const result = editingSemester
      ? await updateSemester(editingSemester.id, {
          name: form.name,
          start_date: form.start_date,
          end_date: form.end_date,
          mid_sem_start: form.mid_sem_start || null,
          end_sem_start: form.end_sem_start || null,
        })
      : await createSemester({
          name: form.name,
          start_date: form.start_date,
          end_date: form.end_date,
          mid_sem_start: form.mid_sem_start || null,
          end_sem_start: form.end_sem_start || null,
          is_active: form.is_active,
        })
    setSaving(false)

    if (result.error) {
      setFormError(result.error)
      return
    }

    setModalOpen(false)
  }

  const handleActivate = async (semesterId: string) => {
    setActionError(null)
    setActivatingId(semesterId)
    const result = await setActiveSemester(semesterId)
    setActivatingId(null)
    if (result.error) {
      setActionError(result.error)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteError(null)
    setDeleting(true)
    const result = await deleteSemester(deleteTarget.id)
    setDeleting(false)
    if (result.error) {
      setDeleteError(result.error)
      return
    }
    setDeleteTarget(null)
  }

  return (
    <GlassCard>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--vision-text)]">Semesters</h2>
          <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
            Manage your semesters and choose which one is currently active. Default working days are Monday–Friday.
          </p>
        </div>
        <Button variant="primary" size="sm" icon="add" onClick={openCreate}>
          New Semester
        </Button>
      </div>

      {(actionError || sectionErrors.semesters) && (
        <div
          role="alert"
          className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
        >
          {actionError ?? sectionErrors.semesters}
        </div>
      )}

      {loadingSemesters ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Loading semesters...
        </GlassRow>
      ) : semesters.length === 0 ? (
        <GlassRow className="flex flex-col items-start gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)] text-[var(--vision-primary)]">
              <Icon name="school" size={18} />
            </span>
            <div>
              <div className="text-[14px] font-semibold text-[var(--vision-text)]">
                No semesters yet
              </div>
              <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
                Create your first semester to start adding subjects, weekly timetable slots, and holidays.
              </p>
            </div>
          </div>
          <Button variant="primary" size="sm" icon="add" onClick={openCreate}>
            Create first semester
          </Button>
        </GlassRow>
      ) : (
        <div className="flex flex-col gap-2.5">
          {!activeSemester && (
            <div className="vision-glass-row flex flex-col gap-2.5 border-[var(--vision-secondary-border)] bg-[var(--vision-secondary-soft)] px-3.5 py-3 text-[12px] text-[var(--vision-text)] sm:flex-row sm:items-center sm:justify-between">
              <span>
                No semester is currently marked active. Activate one to unlock subjects, timetable slots, holidays, and attendance.
              </span>
              <Button
                variant="primary"
                size="sm"
                icon="check"
                disabled={activatingId === semesters[0].id}
                onClick={() => handleActivate(semesters[0].id)}
              >
                {activatingId === semesters[0].id
                  ? 'Activating...'
                  : `Activate ${semesters[0].name}`}
              </Button>
            </div>
          )}
          {semesters.map((sem) => (
            <GlassRow
              key={sem.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-[14px] font-semibold text-[var(--vision-text)]">
                    {sem.name}
                  </span>
                  {sem.is_active && (
                    <Badge tone="primary" icon="check_circle">
                      Active
                    </Badge>
                  )}
                </div>
                <div className="vision-tabular mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[var(--vision-text-muted)]">
                  <span>
                    {sem.start_date} → {sem.end_date}
                  </span>
                  {sem.mid_sem_start && <span>Mid-Sem: {sem.mid_sem_start}</span>}
                  {sem.end_sem_start && <span>End-Sem: {sem.end_sem_start}</span>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                {!sem.is_active && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon="check"
                    disabled={activatingId === sem.id}
                    onClick={() => handleActivate(sem.id)}
                  >
                    {activatingId === sem.id ? 'Activating...' : 'Set active'}
                  </Button>
                )}
                <Button
                  variant="quiet"
                  size="sm"
                  icon="edit"
                  onClick={() => openEdit(sem)}
                  aria-label={`Edit ${sem.name}`}
                >
                  Edit
                </Button>
                <Button
                  variant="quiet"
                  size="sm"
                  icon="delete"
                  onClick={() => {
                    setDeleteError(null)
                    setDeleteTarget(sem)
                  }}
                  aria-label={`Delete ${sem.name}`}
                  className="text-[var(--vision-error)] hover:bg-[var(--vision-error-soft)] hover:text-[var(--vision-error)]"
                >
                  Delete
                </Button>
              </div>
            </GlassRow>
          ))}
        </div>
      )}

      {/* Create / Edit Semester Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingSemester ? 'Edit Semester' : 'Create Semester'}
        description="Set the academic window and optional examination start dates."
        footer={
          <>
            <Button variant="quiet" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="semester-form"
              variant="primary"
              icon="check"
              disabled={saving}
            >
              {saving ? 'Saving...' : editingSemester ? 'Save changes' : 'Create semester'}
            </Button>
          </>
        }
      >
        <form id="semester-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="Semester name"
            placeholder="e.g., Semester 2 (Spring 2027)"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            disabled={saving}
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Start date"
              type="date"
              value={form.start_date}
              onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
              disabled={saving}
              required
            />
            <Input
              label="End date"
              type="date"
              value={form.end_date}
              onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
              disabled={saving}
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Mid-Sem start (optional)"
              type="date"
              value={form.mid_sem_start}
              onChange={(e) => setForm((f) => ({ ...f, mid_sem_start: e.target.value }))}
              disabled={saving}
            />
            <Input
              label="End-Sem start (optional)"
              type="date"
              value={form.end_sem_start}
              onChange={(e) => setForm((f) => ({ ...f, end_sem_start: e.target.value }))}
              disabled={saving}
            />
          </div>
          {!editingSemester && activeSemester && (
            <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[var(--vision-text-secondary)]">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                disabled={saving}
                className="h-4 w-4 accent-[var(--vision-primary)]"
              />
              Set as active semester immediately
            </label>
          )}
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

      {/* Delete Semester Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Semester?"
        description="This action permanently deletes the semester and all linked records."
        footer={
          <>
            <Button variant="quiet" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              icon="delete_forever"
              disabled={deleting}
              onClick={handleDelete}
            >
              {deleting ? 'Deleting...' : 'Delete semester'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
            Deleting <strong>{deleteTarget?.name}</strong> will permanently cascade and remove all linked <strong>subjects, weekly timetable entries, holidays, lectures, attendance logs, tasks, assignments, revisions, assessments, and calendar events</strong> belonging to this semester.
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
