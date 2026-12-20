import { useState, type FormEvent } from 'react'
import { useAcademic } from '../../contexts/AcademicContext'
import { useAuth } from '../../contexts/AuthContext'
import { SUBJECT_COLOR_PRESETS, type Subject } from '../../types/academic'
import { Badge, Button, GlassCard, GlassRow, Input, Modal } from '../ui'

type SubjectFormState = {
  code: string
  name: string
  credits: string
  min_attendance_pct: string
  color: string
  faculty: string
  room: string
}

export function SubjectsSection() {
  const { profile } = useAuth()
  const {
    activeSemester,
    subjects,
    loadingSemesterData,
    sectionErrors,
    createSubject,
    updateSubject,
    deleteSubject,
  } = useAcademic()

  const defaultTarget = Number(profile?.default_attendance_target ?? 75)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null)
  const [form, setForm] = useState<SubjectFormState>({
    code: '',
    name: '',
    credits: '3',
    min_attendance_pct: String(defaultTarget),
    color: SUBJECT_COLOR_PRESETS[0],
    faculty: '',
    room: '',
  })
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const totalCredits = subjects.reduce((sum, s) => sum + Number(s.credits), 0)

  const openCreate = () => {
    setEditingSubject(null)
    setForm({
      code: '',
      name: '',
      credits: '3',
      min_attendance_pct: String(Number(profile?.default_attendance_target ?? 75)),
      color: SUBJECT_COLOR_PRESETS[subjects.length % SUBJECT_COLOR_PRESETS.length],
      faculty: '',
      room: '',
    })
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (sub: Subject) => {
    setEditingSubject(sub)
    setForm({
      code: sub.code,
      name: sub.name,
      credits: String(Number(sub.credits)),
      min_attendance_pct: String(Number(sub.min_attendance_pct)),
      color: sub.color,
      faculty: sub.faculty ?? '',
      room: sub.room ?? '',
    })
    setFormError(null)
    setModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    const creditsNum = Number(form.credits)
    const minPctNum = Number(form.min_attendance_pct)

    if (!form.code.trim()) {
      setFormError('Enter a subject code (e.g., CS201).')
      return
    }
    if (!form.name.trim()) {
      setFormError('Enter a subject name.')
      return
    }
    if (!Number.isFinite(creditsNum) || creditsNum < 0) {
      setFormError('Credits must be 0 or higher.')
      return
    }
    if (!Number.isFinite(minPctNum) || minPctNum < 0 || minPctNum > 100) {
      setFormError('Minimum attendance must be between 0% and 100%.')
      return
    }

    setSaving(true)
    const payload = {
      code: form.code,
      name: form.name,
      credits: creditsNum,
      min_attendance_pct: minPctNum,
      color: form.color,
      faculty: form.faculty.trim() || null,
      room: form.room.trim() || null,
    }
    const result = editingSubject
      ? await updateSubject(editingSubject.id, payload)
      : await createSubject(payload)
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
    const result = await deleteSubject(deleteTarget.id)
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
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
              Subjects &amp; Credits
            </h2>
            {activeSemester && subjects.length > 0 && (
              <Badge tone="neutral" mono>
                {totalCredits % 1 === 0 ? totalCredits : totalCredits.toFixed(1)} credits total
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
            {activeSemester
              ? `Subjects in ${activeSemester.name}`
              : 'Create or activate a semester to add subjects.'}
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon="add"
          disabled={!activeSemester}
          onClick={openCreate}
        >
          Add Subject
        </Button>
      </div>

      {sectionErrors.subjects && (
        <div
          role="alert"
          className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
        >
          Could not load subjects: {sectionErrors.subjects}
        </div>
      )}

      {!activeSemester ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Create and activate a semester above before adding subjects.
        </GlassRow>
      ) : loadingSemesterData ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Loading subjects...
        </GlassRow>
      ) : subjects.length === 0 ? (
        <GlassRow className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[13px] text-[var(--vision-text-muted)]">
            No subjects added to this semester yet.
          </span>
          <Button variant="primary" size="sm" icon="add" onClick={openCreate}>
            Add first subject
          </Button>
        </GlassRow>
      ) : (
        <div className="flex flex-col gap-2">
          {subjects.map((subject) => (
            <GlassRow
              key={subject.id}
              className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: subject.color }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-[var(--vision-text)]">
                    <span className="vision-tabular mr-1.5 text-[var(--vision-text-secondary)]">
                      {subject.code}
                    </span>
                    {subject.name}
                  </div>
                  <div className="truncate text-[11px] text-[var(--vision-text-muted)]">
                    {Number(subject.credits)} cr · Min {Number(subject.min_attendance_pct)}%
                    {subject.faculty ? ` · ${subject.faculty}` : ''}
                    {subject.room ? ` · ${subject.room}` : ''}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 sm:shrink-0">
                <Badge
                  tone={Number(subject.min_attendance_pct) !== defaultTarget ? 'secondary' : 'primary'}
                  mono
                  className="mr-1"
                >
                  {Number(subject.min_attendance_pct)}%
                </Badge>
                <Button
                  variant="quiet"
                  size="sm"
                  icon="edit"
                  onClick={() => openEdit(subject)}
                  aria-label={`Edit ${subject.code}`}
                  className="px-2"
                />
                <Button
                  variant="quiet"
                  size="sm"
                  icon="delete"
                  onClick={() => {
                    setDeleteError(null)
                    setDeleteTarget(subject)
                  }}
                  aria-label={`Delete ${subject.code}`}
                  className="px-2 text-[var(--vision-error)] hover:bg-[var(--vision-error-soft)] hover:text-[var(--vision-error)]"
                />
              </div>
            </GlassRow>
          ))}
        </div>
      )}

      {/* Add / Edit Subject Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingSubject ? 'Edit Subject' : 'Add Subject'}
        description="Per-subject attendance requirement defaults to your global target and can be overridden here."
        footer={
          <>
            <Button variant="quiet" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="subject-form"
              variant="primary"
              icon="check"
              disabled={saving}
            >
              {saving ? 'Saving...' : editingSubject ? 'Save changes' : 'Add subject'}
            </Button>
          </>
        }
      >
        <form id="subject-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Code"
              placeholder="CS201"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              disabled={saving}
              required
            />
            <div className="sm:col-span-2">
              <Input
                label="Subject name"
                placeholder="Data Structures & Algorithms"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                disabled={saving}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Credits"
              type="number"
              step="0.5"
              min={0}
              value={form.credits}
              onChange={(e) => setForm((f) => ({ ...f, credits: e.target.value }))}
              disabled={saving}
            />
            <Input
              label="Min. attendance (%)"
              type="number"
              step="0.5"
              min={0}
              max={100}
              value={form.min_attendance_pct}
              onChange={(e) => setForm((f) => ({ ...f, min_attendance_pct: e.target.value }))}
              disabled={saving}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Faculty (optional)"
              placeholder="Dr. Kavita Rao"
              value={form.faculty}
              onChange={(e) => setForm((f) => ({ ...f, faculty: e.target.value }))}
              disabled={saving}
            />
            <Input
              label="Default room (optional)"
              placeholder="LH-204"
              value={form.room}
              onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-[var(--vision-text-secondary)]">
              Accent color
            </span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLOR_PRESETS.map((hex) => {
                const selected = form.color.toLowerCase() === hex.toLowerCase()
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, color: hex }))}
                    aria-label={`Select color ${hex}`}
                    aria-pressed={selected}
                    className={`vision-focus-ring h-7 w-7 cursor-pointer rounded-full border-2 transition-transform ${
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

      {/* Delete Subject Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Subject?"
        description="This action permanently deletes the subject and its linked records."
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
              {deleting ? 'Deleting...' : 'Delete subject'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
            Deleting <strong>{deleteTarget?.code} · {deleteTarget?.name}</strong> will permanently cascade and remove its linked <strong>timetable entries, lectures, attendance logs, syllabus units/topics, revisions, assignments, and assessments</strong>. General tasks linked to it will simply be detached.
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
