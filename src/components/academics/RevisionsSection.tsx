import { useEffect, useState, type FormEvent } from 'react'
import { formatLocalDateDisplay, getTodayLocalISO } from '../../utils/lectureGenerator'
import type {
  Revision,
  RevisionInput,
  ServiceResult,
  Subject,
  SyllabusTopic,
} from '../../types/academic'
import { Button, GlassCard, GlassRow, Icon, Input, Modal, Select } from '../ui'

type RevisionsSectionProps = {
  subjects: Subject[]
  selectedSubjectId: string
  topics: SyllabusTopic[]
  revisions: Revision[]
  loading: boolean
  error: string | null
  presetTopic: SyllabusTopic | null
  onClearPresetTopic: () => void
  onCreateRevision: (
    input: Omit<RevisionInput, 'semester_id' | 'subject_id'>,
  ) => Promise<ServiceResult<Revision>>
  onUpdateRevision: (
    revisionId: string,
    input: Omit<RevisionInput, 'semester_id' | 'subject_id'>,
  ) => Promise<ServiceResult<Revision>>
  onToggleCompleted: (revisionId: string, isCompleted: boolean) => Promise<ServiceResult<Revision>>
  onDeleteRevision: (revisionId: string) => Promise<ServiceResult<null>>
}

export function RevisionsSection({
  subjects,
  selectedSubjectId,
  topics,
  revisions,
  loading,
  error,
  presetTopic,
  onClearPresetTopic,
  onCreateRevision,
  onUpdateRevision,
  onToggleCompleted,
  onDeleteRevision,
}: RevisionsSectionProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRevision, setEditingRevision] = useState<Revision | null>(null)
  const [topicId, setTopicId] = useState('')
  const [scheduledDate, setScheduledDate] = useState(getTodayLocalISO)
  const [scheduledTime, setScheduledTime] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [inlineError, setInlineError] = useState<string | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<Revision | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const subjectsById = new Map(subjects.map((s) => [s.id, s]))
  const topicsById = new Map(topics.map((t) => [t.id, t]))

  const visibleRevisions =
    selectedSubjectId === 'all'
      ? revisions
      : revisions.filter((r) => r.subject_id === selectedSubjectId)

  // Allow quick-scheduling directly from a topic row in SyllabusSection.
  useEffect(() => {
    if (!presetTopic) return
    setEditingRevision(null)
    setTopicId(presetTopic.id)
    setScheduledDate(getTodayLocalISO())
    setScheduledTime('')
    setFormError(null)
    setModalOpen(true)
    onClearPresetTopic()
  }, [presetTopic, onClearPresetTopic])

  const openCreate = () => {
    setEditingRevision(null)
    const filteredTopics =
      selectedSubjectId === 'all'
        ? topics
        : topics.filter((t) => t.subject_id === selectedSubjectId)
    setTopicId(filteredTopics[0]?.id ?? topics[0]?.id ?? '')
    setScheduledDate(getTodayLocalISO())
    setScheduledTime('')
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (rev: Revision) => {
    setEditingRevision(rev)
    setTopicId(rev.topic_id)
    setScheduledDate(rev.scheduled_date)
    setScheduledTime(rev.scheduled_time ?? '')
    setFormError(null)
    setModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)
    if (!topicId) {
      setFormError('Select a syllabus topic.')
      return
    }
    if (!scheduledDate) {
      setFormError('Select a scheduled date.')
      return
    }

    setSaving(true)
    const payload = {
      topic_id: topicId,
      scheduled_date: scheduledDate,
      scheduled_time: scheduledTime.trim() || null,
      is_completed: editingRevision?.is_completed ?? false,
    }
    const result = editingRevision
      ? await onUpdateRevision(editingRevision.id, payload)
      : await onCreateRevision(payload)
    setSaving(false)

    if (result.error) {
      setFormError(result.error)
      return
    }
    setModalOpen(false)
  }

  const handleToggle = async (rev: Revision) => {
    setInlineError(null)
    setTogglingId(rev.id)
    const result = await onToggleCompleted(rev.id, !rev.is_completed)
    setTogglingId(null)
    if (result.error) {
      setInlineError(`Could not update revision: ${result.error}`)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteError(null)
    setDeleting(true)
    const result = await onDeleteRevision(deleteTarget.id)
    setDeleting(false)
    if (result.error) {
      setDeleteError(result.error)
      return
    }
    setDeleteTarget(null)
  }

  return (
    <GlassCard className="lg:col-span-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--vision-text)]">Revisions</h2>
          <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
            Pending first, sorted by date &amp; time.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon="add" onClick={openCreate}>
          Schedule
        </Button>
      </div>

      {(error || inlineError) && (
        <div
          role="alert"
          className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
        >
          {inlineError ?? error}
        </div>
      )}

      {loading ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Loading revisions...
        </GlassRow>
      ) : visibleRevisions.length === 0 ? (
        <GlassRow className="flex flex-col items-start gap-2 py-4">
          <span className="text-[13px] text-[var(--vision-text-muted)]">
            {topics.length === 0
              ? 'Add a syllabus unit and topic first to schedule revisions.'
              : 'No revisions scheduled for this selection yet.'}
          </span>
          {topics.length > 0 && (
            <Button variant="secondary" size="sm" icon="event_repeat" onClick={openCreate}>
              Schedule revision
            </Button>
          )}
        </GlassRow>
      ) : (
        <div className="flex flex-col gap-2.5">
          {visibleRevisions.map((rev) => {
            const subject = subjectsById.get(rev.subject_id)
            const topic = topicsById.get(rev.topic_id)

            return (
              <GlassRow key={rev.id} interactive className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <button
                      type="button"
                      disabled={togglingId === rev.id}
                      onClick={() => handleToggle(rev)}
                      aria-label={
                        rev.is_completed
                          ? `Mark "${topic?.title ?? 'revision'}" pending`
                          : `Mark "${topic?.title ?? 'revision'}" completed`
                      }
                      className={`vision-focus-ring mt-0.5 inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                        rev.is_completed
                          ? 'border-[var(--vision-primary)] bg-[var(--vision-primary)] text-[var(--vision-on-primary)]'
                          : 'border-[var(--vision-glass-border)] text-transparent hover:border-[var(--vision-primary)]'
                      }`}
                    >
                      <Icon name="check" size={13} />
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span
                          className="vision-tabular text-[11px] font-semibold"
                          style={{ color: subject?.color ?? 'var(--vision-tertiary)' }}
                        >
                          {subject?.code ?? 'SUBJ'}
                        </span>
                        <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                          {formatLocalDateDisplay(rev.scheduled_date)}
                          {rev.scheduled_time ? ` · ${rev.scheduled_time}` : ''}
                        </span>
                      </div>
                      <div
                        className={`mt-0.5 text-[13px] font-semibold ${
                          rev.is_completed
                            ? 'text-[var(--vision-text-muted)] line-through'
                            : 'text-[var(--vision-text)]'
                        }`}
                      >
                        {topic?.title ?? 'Linked topic'}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <Button
                      variant="quiet"
                      size="sm"
                      icon="edit"
                      onClick={() => openEdit(rev)}
                      aria-label="Edit revision"
                      className="h-7 w-7 px-0"
                    />
                    <Button
                      variant="quiet"
                      size="sm"
                      icon="delete"
                      onClick={() => {
                        setDeleteError(null)
                        setDeleteTarget(rev)
                      }}
                      aria-label="Delete revision"
                      className="h-7 w-7 px-0 text-[var(--vision-error)] hover:bg-[var(--vision-error-soft)] hover:text-[var(--vision-error)]"
                    />
                  </div>
                </div>
              </GlassRow>
            )
          })}
        </div>
      )}

      {/* Schedule / Edit Revision Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingRevision ? 'Edit Revision' : 'Schedule Revision'}
        footer={
          <>
            <Button variant="quiet" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            {topics.length > 0 && (
              <Button
                type="submit"
                form="revision-form"
                variant="primary"
                icon="event_repeat"
                disabled={saving}
              >
                {saving ? 'Saving...' : editingRevision ? 'Save changes' : 'Schedule'}
              </Button>
            )}
          </>
        }
      >
        {topics.length === 0 ? (
          <div className="vision-glass-row border-[var(--vision-secondary-border)] bg-[var(--vision-secondary-soft)] p-4 text-[13px] text-[var(--vision-text)]">
            Add at least one syllabus unit and topic in the Syllabus panel first, then come back to schedule a revision session for it.
          </div>
        ) : (
          <form id="revision-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <Select
              label="Syllabus topic"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              disabled={saving}
            >
              {topics.map((t) => {
                const sub = subjectsById.get(t.subject_id)
                return (
                  <option key={t.id} value={t.id}>
                    {sub ? `${sub.code} · ` : ''}
                    {t.title}
                  </option>
                )
              })}
            </Select>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Scheduled date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                disabled={saving}
                required
              />
              <Input
                label="Time (optional)"
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                disabled={saving}
              />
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
        )}
      </Modal>

      {/* Delete Revision Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Revision?"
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
              {deleting ? 'Deleting...' : 'Delete revision'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
            Remove the revision scheduled on{' '}
            <strong>
              {deleteTarget ? formatLocalDateDisplay(deleteTarget.scheduled_date) : ''}
            </strong>
            ?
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
