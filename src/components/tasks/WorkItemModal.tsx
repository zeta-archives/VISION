import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  getDefaultDueDateTimeLocal,
  isoToLocalDateTimeInput,
  localDateTimeInputToIso,
} from '../../services/assignments'
import { validateHttpUrl } from '../../services/syllabus'
import type {
  Assignment,
  AssignmentInput,
  AssignmentStatus,
  PriorityLevel,
  ServiceResult,
  Subject,
  Task,
  TaskInput,
} from '../../types/academic'
import { Button, Input, Modal, Select, Textarea } from '../ui'

export type EditingWorkItem =
  | { kind: 'assignment'; record: Assignment }
  | { kind: 'task'; record: Task }
  | null

type WorkItemKind = 'assignment' | 'task'

type WorkItemModalProps = {
  open: boolean
  onClose: () => void
  subjects: Subject[]
  editingItem: EditingWorkItem
  onCreateAssignment: (
    input: Omit<AssignmentInput, 'semester_id'>,
  ) => Promise<ServiceResult<Assignment>>
  onUpdateAssignment: (
    assignmentId: string,
    input: Omit<AssignmentInput, 'semester_id'>,
  ) => Promise<ServiceResult<Assignment>>
  onCreateTask: (input: Omit<TaskInput, 'semester_id'>) => Promise<ServiceResult<Task>>
  onUpdateTask: (
    taskId: string,
    input: Omit<TaskInput, 'semester_id'>,
  ) => Promise<ServiceResult<Task>>
}

export function WorkItemModal({
  open,
  onClose,
  subjects,
  editingItem,
  onCreateAssignment,
  onUpdateAssignment,
  onCreateTask,
  onUpdateTask,
}: WorkItemModalProps) {
  const isEditing = Boolean(editingItem)
  const hasSubjects = subjects.length > 0

  const [kind, setKind] = useState<WorkItemKind>('assignment')
  const [title, setTitle] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [priority, setPriority] = useState<PriorityLevel>('medium')
  const [notes, setNotes] = useState('')
  // Assignment-only
  const [dueAtLocal, setDueAtLocal] = useState('')
  const [assignmentStatus, setAssignmentStatus] = useState<AssignmentStatus>('not_started')
  const [referenceUrl, setReferenceUrl] = useState('')
  // Task-only
  const [dueDate, setDueDate] = useState('')

  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setFormError(null)

    if (editingItem?.kind === 'assignment') {
      const a = editingItem.record
      setKind('assignment')
      setTitle(a.title)
      setSubjectId(a.subject_id)
      setPriority(a.priority)
      setNotes(a.description ?? '')
      setDueAtLocal(isoToLocalDateTimeInput(a.due_at))
      setAssignmentStatus(a.status)
      setReferenceUrl(a.reference_url ?? '')
      setDueDate('')
      return
    }

    if (editingItem?.kind === 'task') {
      const t = editingItem.record
      setKind('task')
      setTitle(t.title)
      // Preserve None (general) when editing a general task (subject_id: null).
      setSubjectId(t.subject_id ?? '')
      setPriority(t.priority)
      setNotes(t.details ?? '')
      setDueDate(t.due_date ?? '')
      setDueAtLocal('')
      setAssignmentStatus('not_started')
      setReferenceUrl('')
      return
    }

    // Creating new: default straight to Task when no subjects exist.
    const defaultKind: WorkItemKind = subjects.length === 0 ? 'task' : 'assignment'
    setKind(defaultKind)
    setTitle('')
    setSubjectId(defaultKind === 'assignment' ? subjects[0]?.id ?? '' : '')
    setPriority('medium')
    setNotes('')
    setDueAtLocal(getDefaultDueDateTimeLocal())
    setAssignmentStatus('not_started')
    setReferenceUrl('')
    setDueDate('')
  }, [open, editingItem, subjects])

  const handleKindChange = (nextKind: WorkItemKind) => {
    if (isEditing) return
    if (nextKind === 'assignment' && !hasSubjects) return
    setKind(nextKind)
    setFormError(null)
    if (nextKind === 'assignment' && !subjectId && subjects[0]) {
      setSubjectId(subjects[0].id)
    }
    if (nextKind === 'assignment' && !dueAtLocal) {
      setDueAtLocal(getDefaultDueDateTimeLocal())
    }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (!title.trim()) {
      setFormError(kind === 'assignment' ? 'Enter an assignment title.' : 'Enter a task title.')
      return
    }

    if (kind === 'assignment') {
      if (!subjectId) {
        setFormError('Select a subject for this assignment.')
        return
      }
      const dueIso = localDateTimeInputToIso(dueAtLocal)
      if (!dueIso) {
        setFormError('Enter a valid due date and time.')
        return
      }
      const urlCheck = validateHttpUrl(referenceUrl)
      if (urlCheck.error) {
        setFormError(urlCheck.error)
        return
      }

      setSaving(true)
      const payload: Omit<AssignmentInput, 'semester_id'> = {
        subject_id: subjectId,
        title: title.trim(),
        description: notes.trim() || null,
        due_at: dueIso,
        priority,
        status: assignmentStatus,
        reference_url: urlCheck.url,
      }
      const result =
        editingItem?.kind === 'assignment'
          ? await onUpdateAssignment(editingItem.record.id, payload)
          : await onCreateAssignment(payload)
      setSaving(false)

      if (result.error) {
        setFormError(result.error)
        return
      }
      onClose()
      return
    }

    // General task
    setSaving(true)
    const payload: Omit<TaskInput, 'semester_id'> = {
      subject_id: subjectId.trim() || null,
      title: title.trim(),
      details: notes.trim() || null,
      due_date: dueDate.trim() || null,
      priority,
      is_completed: editingItem?.kind === 'task' ? editingItem.record.is_completed : false,
    }
    const result =
      editingItem?.kind === 'task'
        ? await onUpdateTask(editingItem.record.id, payload)
        : await onCreateTask(payload)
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
      title={
        isEditing
          ? editingItem?.kind === 'assignment'
            ? 'Edit Assignment'
            : 'Edit Task'
          : 'Create Task or Assignment'
      }
      footer={
        <>
          <Button variant="quiet" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="work-item-form"
            variant="primary"
            icon="check"
            disabled={saving}
          >
            {saving
              ? 'Saving...'
              : isEditing
                ? 'Save changes'
                : kind === 'assignment'
                  ? 'Create assignment'
                  : 'Create task'}
          </Button>
        </>
      }
    >
      <form id="work-item-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {/* Kind switcher — locked while editing */}
        {!isEditing && (
          <div className="flex flex-col gap-2">
            <div
              className="grid grid-cols-2 gap-1 rounded-full border border-[var(--vision-glass-border)] bg-[var(--vision-glass-row)] p-1"
              role="group"
              aria-label="Item type"
            >
              <button
                type="button"
                disabled={!hasSubjects || saving}
                onClick={() => handleKindChange('assignment')}
                aria-pressed={kind === 'assignment'}
                className={`vision-focus-ring cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  kind === 'assignment'
                    ? 'bg-[var(--vision-primary)] text-[var(--vision-on-primary)]'
                    : 'text-[var(--vision-text-secondary)] hover:text-[var(--vision-text)]'
                }`}
              >
                Assignment
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleKindChange('task')}
                aria-pressed={kind === 'task'}
                className={`vision-focus-ring cursor-pointer rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                  kind === 'task'
                    ? 'bg-[var(--vision-primary)] text-[var(--vision-on-primary)]'
                    : 'text-[var(--vision-text-secondary)] hover:text-[var(--vision-text)]'
                }`}
              >
                General Task
              </button>
            </div>
            {!hasSubjects && (
              <p className="text-[12px] text-[var(--vision-text-muted)]">
                Assignments require a subject.{' '}
                <Link
                  to="/settings"
                  onClick={onClose}
                  className="font-semibold text-[var(--vision-primary)] hover:underline"
                >
                  Add subjects in Settings
                </Link>{' '}
                or create a general task below.
              </p>
            )}
          </div>
        )}

        <Input
          label="Title"
          placeholder={
            kind === 'assignment'
              ? 'e.g., Operating Systems Assignment 2'
              : 'e.g., Download mid-sem hall ticket'
          }
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={saving}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label={kind === 'assignment' ? 'Subject' : 'Subject (optional)'}
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            disabled={saving}
          >
            {kind === 'task' && <option value="">None (general)</option>}
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </Select>

          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            disabled={saving}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </Select>
        </div>

        {kind === 'assignment' ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Due date & time"
                type="datetime-local"
                value={dueAtLocal}
                onChange={(e) => setDueAtLocal(e.target.value)}
                disabled={saving}
                required
              />
              <Select
                label="Status"
                value={assignmentStatus}
                onChange={(e) => setAssignmentStatus(e.target.value as AssignmentStatus)}
                disabled={saving}
              >
                <option value="not_started">Not started</option>
                <option value="in_progress">In progress</option>
                <option value="submitted">Submitted</option>
                <option value="completed">Completed</option>
              </Select>
            </div>
            <Input
              label="Reference URL (optional)"
              type="url"
              placeholder="https://..."
              value={referenceUrl}
              onChange={(e) => setReferenceUrl(e.target.value)}
              disabled={saving}
              hint="Only http:// and https:// links are allowed."
            />
          </>
        ) : (
          <Input
            label="Due date (optional)"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            disabled={saving}
          />
        )}

        <Textarea
          label={kind === 'assignment' ? 'Description (optional)' : 'Details (optional)'}
          placeholder="Instructions, checklist, or extra context"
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
