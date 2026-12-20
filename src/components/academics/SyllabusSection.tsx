import { useState, type FormEvent } from 'react'
import { getSafeExternalHref, validateHttpUrl } from '../../services/syllabus'
import type {
  ServiceResult,
  Subject,
  SyllabusTopic,
  SyllabusTopicInput,
  SyllabusUnit,
  SyllabusUnitInput,
  TopicStatus,
} from '../../types/academic'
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
} from '../ui'

const TOPIC_META: Record<TopicStatus, { label: string; tone: BadgeTone; icon: string }> = {
  not_started: { label: 'Not started', tone: 'neutral', icon: 'radio_button_unchecked' },
  in_progress: { label: 'In progress', tone: 'tertiary', icon: 'timelapse' },
  completed: { label: 'Completed', tone: 'primary', icon: 'check_circle' },
  needs_revision: { label: 'Needs revision', tone: 'secondary', icon: 'replay' },
}

const TOPIC_STATUS_OPTIONS: TopicStatus[] = [
  'not_started',
  'in_progress',
  'completed',
  'needs_revision',
]

type SyllabusSectionProps = {
  subjects: Subject[]
  selectedSubjectId: string
  units: SyllabusUnit[]
  topics: SyllabusTopic[]
  loading: boolean
  unitError: string | null
  topicError: string | null
  onCreateUnit: (input: SyllabusUnitInput) => Promise<ServiceResult<SyllabusUnit>>
  onUpdateUnit: (
    unitId: string,
    input: { title: string; sort_order: number },
  ) => Promise<ServiceResult<SyllabusUnit>>
  onDeleteUnit: (unitId: string) => Promise<ServiceResult<null>>
  onCreateTopic: (
    input: Omit<SyllabusTopicInput, 'subject_id'>,
  ) => Promise<ServiceResult<SyllabusTopic>>
  onUpdateTopic: (
    topicId: string,
    input: Omit<SyllabusTopicInput, 'subject_id'>,
  ) => Promise<ServiceResult<SyllabusTopic>>
  onUpdateTopicStatus: (topicId: string, status: TopicStatus) => Promise<ServiceResult<SyllabusTopic>>
  onDeleteTopic: (topicId: string) => Promise<ServiceResult<null>>
  onScheduleRevision: (topic: SyllabusTopic) => void
}

export function SyllabusSection({
  subjects,
  selectedSubjectId,
  units,
  topics,
  loading,
  unitError,
  topicError,
  onCreateUnit,
  onUpdateUnit,
  onDeleteUnit,
  onCreateTopic,
  onUpdateTopic,
  onUpdateTopicStatus,
  onDeleteTopic,
  onScheduleRevision,
}: SyllabusSectionProps) {
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({})
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null)
  const [inlineError, setInlineError] = useState<string | null>(null)

  // Unit modal state
  const [unitModalOpen, setUnitModalOpen] = useState(false)
  const [editingUnit, setEditingUnit] = useState<SyllabusUnit | null>(null)
  const [unitSubjectId, setUnitSubjectId] = useState('')
  const [unitTitle, setUnitTitle] = useState('')
  const [unitOrder, setUnitOrder] = useState('0')
  const [unitFormError, setUnitFormError] = useState<string | null>(null)
  const [savingUnit, setSavingUnit] = useState(false)

  // Unit delete state
  const [unitDeleteTarget, setUnitDeleteTarget] = useState<SyllabusUnit | null>(null)
  const [deletingUnit, setDeletingUnit] = useState(false)
  const [unitDeleteError, setUnitDeleteError] = useState<string | null>(null)

  // Topic modal state
  const [topicModalOpen, setTopicModalOpen] = useState(false)
  const [editingTopic, setEditingTopic] = useState<SyllabusTopic | null>(null)
  const [topicUnitId, setTopicUnitId] = useState('')
  const [topicTitle, setTopicTitle] = useState('')
  const [topicStatus, setTopicStatus] = useState<TopicStatus>('not_started')
  const [topicNotes, setTopicNotes] = useState('')
  const [topicRefUrl, setTopicRefUrl] = useState('')
  const [topicOrder, setTopicOrder] = useState('0')
  const [topicFormError, setTopicFormError] = useState<string | null>(null)
  const [savingTopic, setSavingTopic] = useState(false)

  // Topic delete state
  const [topicDeleteTarget, setTopicDeleteTarget] = useState<SyllabusTopic | null>(null)
  const [deletingTopic, setDeletingTopic] = useState(false)
  const [topicDeleteError, setTopicDeleteError] = useState<string | null>(null)

  const subjectsById = new Map(subjects.map((s) => [s.id, s]))

  const visibleUnits =
    selectedSubjectId === 'all'
      ? units
      : units.filter((u) => u.subject_id === selectedSubjectId)

  const isUnitExpanded = (unitId: string) => expandedUnits[unitId] ?? true

  const toggleUnit = (unitId: string) => {
    setExpandedUnits((prev) => ({ ...prev, [unitId]: !(prev[unitId] ?? true) }))
  }

  const openCreateUnit = () => {
    setEditingUnit(null)
    const defaultSubjectId =
      selectedSubjectId !== 'all' ? selectedSubjectId : subjects[0]?.id ?? ''
    setUnitSubjectId(defaultSubjectId)
    setUnitTitle('')
    const nextOrder = units.filter((u) => u.subject_id === defaultSubjectId).length
    setUnitOrder(String(nextOrder))
    setUnitFormError(null)
    setUnitModalOpen(true)
  }

  const openEditUnit = (unit: SyllabusUnit) => {
    setEditingUnit(unit)
    setUnitSubjectId(unit.subject_id)
    setUnitTitle(unit.title)
    setUnitOrder(String(Number(unit.sort_order)))
    setUnitFormError(null)
    setUnitModalOpen(true)
  }

  const handleSaveUnit = async (event: FormEvent) => {
    event.preventDefault()
    setUnitFormError(null)
    if (!unitTitle.trim()) {
      setUnitFormError('Enter a unit title.')
      return
    }
    const orderNum = Number(unitOrder)
    const safeOrder = Number.isFinite(orderNum) ? Math.trunc(orderNum) : 0

    setSavingUnit(true)
    const result = editingUnit
      ? await onUpdateUnit(editingUnit.id, { title: unitTitle.trim(), sort_order: safeOrder })
      : await onCreateUnit({
          subject_id: unitSubjectId,
          title: unitTitle.trim(),
          sort_order: safeOrder,
        })
    setSavingUnit(false)

    if (result.error) {
      setUnitFormError(result.error)
      return
    }
    if (result.data) {
      setExpandedUnits((prev) => ({ ...prev, [result.data!.id]: true }))
    }
    setUnitModalOpen(false)
  }

  const handleDeleteUnit = async () => {
    if (!unitDeleteTarget) return
    setUnitDeleteError(null)
    setDeletingUnit(true)
    const result = await onDeleteUnit(unitDeleteTarget.id)
    setDeletingUnit(false)
    if (result.error) {
      setUnitDeleteError(result.error)
      return
    }
    setUnitDeleteTarget(null)
  }

  const openCreateTopic = (unit: SyllabusUnit) => {
    setEditingTopic(null)
    setTopicUnitId(unit.id)
    setTopicTitle('')
    setTopicStatus('not_started')
    setTopicNotes('')
    setTopicRefUrl('')
    const nextOrder = topics.filter((t) => t.unit_id === unit.id).length
    setTopicOrder(String(nextOrder))
    setTopicFormError(null)
    setTopicModalOpen(true)
  }

  const openEditTopic = (topic: SyllabusTopic) => {
    setEditingTopic(topic)
    setTopicUnitId(topic.unit_id)
    setTopicTitle(topic.title)
    setTopicStatus(topic.status)
    setTopicNotes(topic.notes ?? '')
    setTopicRefUrl(topic.reference_url ?? '')
    setTopicOrder(String(Number(topic.sort_order)))
    setTopicFormError(null)
    setTopicModalOpen(true)
  }

  const handleSaveTopic = async (event: FormEvent) => {
    event.preventDefault()
    setTopicFormError(null)
    if (!topicTitle.trim()) {
      setTopicFormError('Enter a topic title.')
      return
    }
    if (!topicUnitId) {
      setTopicFormError('Select a parent unit.')
      return
    }
    const urlCheck = validateHttpUrl(topicRefUrl)
    if (urlCheck.error) {
      setTopicFormError(urlCheck.error)
      return
    }

    const orderNum = Number(topicOrder)
    const safeOrder = Number.isFinite(orderNum) ? Math.trunc(orderNum) : 0

    setSavingTopic(true)
    const payload = {
      unit_id: topicUnitId,
      title: topicTitle.trim(),
      status: topicStatus,
      notes: topicNotes.trim() || null,
      reference_url: urlCheck.url,
      sort_order: safeOrder,
    }
    const result = editingTopic
      ? await onUpdateTopic(editingTopic.id, payload)
      : await onCreateTopic(payload)
    setSavingTopic(false)

    if (result.error) {
      setTopicFormError(result.error)
      return
    }
    setTopicModalOpen(false)
  }

  const handleStatusChange = async (topicId: string, status: TopicStatus) => {
    setInlineError(null)
    setStatusUpdatingId(topicId)
    const result = await onUpdateTopicStatus(topicId, status)
    setStatusUpdatingId(null)
    if (result.error) {
      setInlineError(`Could not update topic status: ${result.error}`)
    }
  }

  const handleDeleteTopic = async () => {
    if (!topicDeleteTarget) return
    setTopicDeleteError(null)
    setDeletingTopic(true)
    const result = await onDeleteTopic(topicDeleteTarget.id)
    setDeletingTopic(false)
    if (result.error) {
      setTopicDeleteError(result.error)
      return
    }
    setTopicDeleteTarget(null)
  }

  return (
    <GlassCard className="lg:col-span-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
            Syllabus Units &amp; Topics
          </h2>
          <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
            Organize modules, track topic progress, and attach optional notes or http(s) references.
          </p>
        </div>
        <Button variant="primary" size="sm" icon="add" onClick={openCreateUnit}>
          New Unit
        </Button>
      </div>

      {(unitError || topicError || inlineError) && (
        <div
          role="alert"
          className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
        >
          {inlineError ?? unitError ?? topicError}
        </div>
      )}

      {loading ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Loading syllabus...
        </GlassRow>
      ) : visibleUnits.length === 0 ? (
        <GlassRow className="flex flex-col items-start gap-2.5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[13px] text-[var(--vision-text-muted)]">
            No syllabus units added for this selection yet.
          </span>
          <Button variant="secondary" size="sm" icon="add" onClick={openCreateUnit}>
            Add first unit
          </Button>
        </GlassRow>
      ) : (
        <div className="flex flex-col gap-3">
          {visibleUnits.map((unit) => {
            const subject = subjectsById.get(unit.subject_id)
            const unitTopics = topics
              .filter((t) => t.unit_id === unit.id)
              .sort(
                (a, b) =>
                  Number(a.sort_order) - Number(b.sort_order) ||
                  a.created_at.localeCompare(b.created_at),
              )
            const completedCount = unitTopics.filter((t) => t.status === 'completed').length
            const pct = unitTopics.length > 0 ? Math.round((completedCount / unitTopics.length) * 100) : 0
            const isOpen = isUnitExpanded(unit.id)

            return (
              <div
                key={unit.id}
                className="overflow-hidden rounded-[14px] border border-[var(--vision-glass-border-subtle)] bg-[var(--vision-glass-row)]"
              >
                <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => toggleUnit(unit.id)}
                    aria-expanded={isOpen}
                    className="vision-focus-ring flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg text-left"
                  >
                    <Icon
                      name={isOpen ? 'expand_less' : 'expand_more'}
                      size={20}
                      className="text-[var(--vision-text-secondary)]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: subject?.color ?? 'var(--vision-primary)' }}
                          aria-hidden="true"
                        />
                        <span className="vision-tabular text-[11px] font-semibold text-[var(--vision-text-muted)]">
                          {subject?.code}
                        </span>
                        <span className="truncate text-[14px] font-semibold text-[var(--vision-text)]">
                          {unit.title}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2.5">
                        <div className="w-24 sm:w-32">
                          <ProgressBar
                            value={pct}
                            tone={pct === 100 ? 'primary' : 'tertiary'}
                            label={`${unit.title} completion ${pct}%`}
                            heightClass="h-1.5"
                          />
                        </div>
                        <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                          {completedCount}/{unitTopics.length} done ({pct}%)
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1 pl-7 sm:pl-0">
                    <Button
                      variant="quiet"
                      size="sm"
                      icon="add"
                      onClick={() => openCreateTopic(unit)}
                      aria-label={`Add topic to ${unit.title}`}
                    >
                      Topic
                    </Button>
                    <Button
                      variant="quiet"
                      size="sm"
                      icon="edit"
                      onClick={() => openEditUnit(unit)}
                      aria-label={`Rename ${unit.title}`}
                      className="px-2"
                    />
                    <Button
                      variant="quiet"
                      size="sm"
                      icon="delete"
                      onClick={() => {
                        setUnitDeleteError(null)
                        setUnitDeleteTarget(unit)
                      }}
                      aria-label={`Delete ${unit.title}`}
                      className="px-2 text-[var(--vision-error)] hover:bg-[var(--vision-error-soft)] hover:text-[var(--vision-error)]"
                    />
                  </div>
                </div>

                {isOpen && (
                  <div className="flex flex-col gap-2 border-t border-[var(--vision-glass-border-subtle)] p-3">
                    {unitTopics.length === 0 ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[var(--vision-surface-lowest)]/30 px-3 py-2.5 text-[12px] text-[var(--vision-text-muted)]">
                        <span>No topics in this unit yet.</span>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon="add"
                          onClick={() => openCreateTopic(unit)}
                        >
                          Add topic
                        </Button>
                      </div>
                    ) : (
                      unitTopics.map((topic) => {
                        const meta = TOPIC_META[topic.status]
                        const safeHref = getSafeExternalHref(topic.reference_url)
                        return (
                          <div
                            key={topic.id}
                            className="flex flex-col gap-2 rounded-[10px] bg-[var(--vision-surface-lowest)]/35 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[13px] font-medium text-[var(--vision-text)]">
                                  {topic.title}
                                </span>
                                <Badge tone={meta.tone} icon={meta.icon}>
                                  {meta.label}
                                </Badge>
                              </div>
                              {topic.notes && (
                                <p className="mt-1 text-[12px] text-[var(--vision-text-muted)]">
                                  {topic.notes}
                                </p>
                              )}
                              {safeHref && (
                                <a
                                  href={safeHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="vision-focus-ring mt-1 inline-flex items-center gap-1 rounded text-[11px] font-medium text-[var(--vision-tertiary)] hover:underline"
                                >
                                  <Icon name="open_in_new" size={13} />
                                  Reference link
                                </a>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                              <select
                                aria-label={`Status for ${topic.title}`}
                                value={topic.status}
                                disabled={statusUpdatingId === topic.id}
                                onChange={(e) =>
                                  handleStatusChange(topic.id, e.target.value as TopicStatus)
                                }
                                className="vision-control h-8 cursor-pointer px-2 text-[12px]"
                              >
                                {TOPIC_STATUS_OPTIONS.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {TOPIC_META[opt].label}
                                  </option>
                                ))}
                              </select>
                              <Button
                                variant="quiet"
                                size="sm"
                                icon="event_repeat"
                                onClick={() => onScheduleRevision(topic)}
                                aria-label={`Schedule revision for ${topic.title}`}
                                className="px-2"
                                title="Schedule revision"
                              />
                              <Button
                                variant="quiet"
                                size="sm"
                                icon="edit"
                                onClick={() => openEditTopic(topic)}
                                aria-label={`Edit ${topic.title}`}
                                className="px-2"
                              />
                              <Button
                                variant="quiet"
                                size="sm"
                                icon="delete"
                                onClick={() => {
                                  setTopicDeleteError(null)
                                  setTopicDeleteTarget(topic)
                                }}
                                aria-label={`Delete ${topic.title}`}
                                className="px-2 text-[var(--vision-error)] hover:bg-[var(--vision-error-soft)] hover:text-[var(--vision-error)]"
                              />
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Create / Edit Unit Modal */}
      <Modal
        open={unitModalOpen}
        onClose={() => !savingUnit && setUnitModalOpen(false)}
        title={editingUnit ? 'Edit Syllabus Unit' : 'Add Syllabus Unit'}
        footer={
          <>
            <Button variant="quiet" disabled={savingUnit} onClick={() => setUnitModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="unit-form"
              variant="primary"
              icon="check"
              disabled={savingUnit}
            >
              {savingUnit ? 'Saving...' : editingUnit ? 'Save changes' : 'Create unit'}
            </Button>
          </>
        }
      >
        <form id="unit-form" onSubmit={handleSaveUnit} noValidate className="flex flex-col gap-4">
          {!editingUnit && (
            <Select
              label="Subject"
              value={unitSubjectId}
              onChange={(e) => setUnitSubjectId(e.target.value)}
              disabled={savingUnit}
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </Select>
          )}
          <Input
            label="Unit title"
            placeholder="e.g., Unit 1 · Linear Structures & Complexity"
            value={unitTitle}
            onChange={(e) => setUnitTitle(e.target.value)}
            disabled={savingUnit}
            required
          />
          <Input
            label="Sort order"
            type="number"
            step="1"
            value={unitOrder}
            onChange={(e) => setUnitOrder(e.target.value)}
            disabled={savingUnit}
          />
          {unitFormError && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
            >
              {unitFormError}
            </div>
          )}
        </form>
      </Modal>

      {/* Delete Unit Confirmation */}
      <Modal
        open={Boolean(unitDeleteTarget)}
        onClose={() => !deletingUnit && setUnitDeleteTarget(null)}
        title="Delete Syllabus Unit?"
        description="This permanently removes the unit and all nested records."
        footer={
          <>
            <Button variant="quiet" disabled={deletingUnit} onClick={() => setUnitDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              icon="delete_forever"
              disabled={deletingUnit}
              onClick={handleDeleteUnit}
            >
              {deletingUnit ? 'Deleting...' : 'Delete unit'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
            Deleting <strong>{unitDeleteTarget?.title}</strong> will permanently remove all of its <strong>syllabus topics</strong> and any <strong>scheduled revisions</strong> linked to those topics.
          </p>
          {unitDeleteError && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
            >
              {unitDeleteError}
            </div>
          )}
        </div>
      </Modal>

      {/* Create / Edit Topic Modal */}
      <Modal
        open={topicModalOpen}
        onClose={() => !savingTopic && setTopicModalOpen(false)}
        title={editingTopic ? 'Edit Syllabus Topic' : 'Add Syllabus Topic'}
        footer={
          <>
            <Button variant="quiet" disabled={savingTopic} onClick={() => setTopicModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="topic-form"
              variant="primary"
              icon="check"
              disabled={savingTopic}
            >
              {savingTopic ? 'Saving...' : editingTopic ? 'Save changes' : 'Add topic'}
            </Button>
          </>
        }
      >
        <form id="topic-form" onSubmit={handleSaveTopic} noValidate className="flex flex-col gap-4">
          <Select
            label="Parent unit"
            value={topicUnitId}
            onChange={(e) => setTopicUnitId(e.target.value)}
            disabled={savingTopic}
          >
            {units.map((u) => {
              const sub = subjectsById.get(u.subject_id)
              return (
                <option key={u.id} value={u.id}>
                  {sub ? `${sub.code} · ` : ''}
                  {u.title}
                </option>
              )
            })}
          </Select>
          <Input
            label="Topic title"
            placeholder="e.g., AVL rotations & balancing"
            value={topicTitle}
            onChange={(e) => setTopicTitle(e.target.value)}
            disabled={savingTopic}
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Status"
              value={topicStatus}
              onChange={(e) => setTopicStatus(e.target.value as TopicStatus)}
              disabled={savingTopic}
            >
              {TOPIC_STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {TOPIC_META[opt].label}
                </option>
              ))}
            </Select>
            <Input
              label="Sort order"
              type="number"
              step="1"
              value={topicOrder}
              onChange={(e) => setTopicOrder(e.target.value)}
              disabled={savingTopic}
            />
          </div>
          <Input
            label="Reference URL (optional)"
            type="url"
            placeholder="https://..."
            value={topicRefUrl}
            onChange={(e) => setTopicRefUrl(e.target.value)}
            disabled={savingTopic}
            hint="Only http:// and https:// links are allowed."
          />
          <Textarea
            label="Notes (optional)"
            placeholder="Key formulas, textbook pages, or reminders"
            value={topicNotes}
            onChange={(e) => setTopicNotes(e.target.value)}
            disabled={savingTopic}
          />
          {topicFormError && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
            >
              {topicFormError}
            </div>
          )}
        </form>
      </Modal>

      {/* Delete Topic Confirmation */}
      <Modal
        open={Boolean(topicDeleteTarget)}
        onClose={() => !deletingTopic && setTopicDeleteTarget(null)}
        title="Delete Topic?"
        description="This permanently removes the topic and its scheduled revisions."
        footer={
          <>
            <Button variant="quiet" disabled={deletingTopic} onClick={() => setTopicDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              icon="delete"
              disabled={deletingTopic}
              onClick={handleDeleteTopic}
            >
              {deletingTopic ? 'Deleting...' : 'Delete topic'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
            Deleting <strong>{topicDeleteTarget?.title}</strong> will also permanently remove any <strong>scheduled revisions</strong> linked to it.
          </p>
          {topicDeleteError && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
            >
              {topicDeleteError}
            </div>
          )}
        </div>
      </Modal>
    </GlassCard>
  )
}
