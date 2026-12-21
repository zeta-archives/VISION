import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import { WorkItemModal, type EditingWorkItem } from '../components/tasks/WorkItemModal'
import {
  Badge,
  Button,
  GlassCard,
  GlassRow,
  Icon,
  Modal,
  Select,
  type BadgeTone,
} from '../components/ui'
import { useAcademic } from '../contexts/AcademicContext'
import { useTasksData } from '../hooks/useTasksData'
import { formatLocalDateTimeDisplay } from '../services/assignments'
import { getSafeExternalHref } from '../services/syllabus'
import type { AssignmentStatus, PriorityLevel } from '../types/academic'
import { formatLocalDateDisplay, getTodayLocalISO, parseLocalDate } from '../utils/lectureGenerator'

type StatusTab = 'upcoming' | 'overdue' | 'completed' | 'all'
type TypeFilter = 'all' | 'assignment' | 'task'

const PRIORITY_TONE: Record<PriorityLevel, BadgeTone> = {
  low: 'neutral',
  medium: 'tertiary',
  high: 'secondary',
}

const ASSIGNMENT_STATUS_META: Record<AssignmentStatus, { label: string; tone: BadgeTone }> = {
  not_started: { label: 'Not started', tone: 'neutral' },
  in_progress: { label: 'In progress', tone: 'tertiary' },
  submitted: { label: 'Submitted', tone: 'primary' },
  completed: { label: 'Completed', tone: 'primary' },
}

const ASSIGNMENT_STATUS_OPTIONS: AssignmentStatus[] = [
  'not_started',
  'in_progress',
  'submitted',
  'completed',
]

type UnifiedWorkItem = {
  key: string
  id: string
  kind: 'assignment' | 'task'
  subjectId: string | null
  title: string
  details: string | null
  priority: PriorityLevel
  isDone: boolean
  isOverdue: boolean
  displayDue: string
  sortKey: number | null // ms timestamp for deterministic sorting (null = undated)
  referenceUrl: string | null
  assignmentStatus?: AssignmentStatus
  raw: EditingWorkItem
}

export function TasksPage() {
  const { activeSemester, subjects, loadingSemesters } = useAcademic()
  const {
    assignments,
    tasks,
    loading,
    sectionErrors,
    createAssignment,
    updateAssignment,
    updateAssignmentStatus,
    deleteAssignment,
    createTask,
    updateTask,
    toggleTaskCompleted,
    deleteTask,
  } = useTasksData()

  const [tab, setTab] = useState<StatusTab>('upcoming')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [subjectFilter, setSubjectFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<EditingWorkItem>(null)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<UnifiedWorkItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  // Compute current date/time inside component so overdue stays fresh if left open.
  const nowMs = Date.now()
  const todayIso = getTodayLocalISO()

  const subjectsById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects])

  const allItems = useMemo<UnifiedWorkItem[]>(() => {
    const assignmentItems: UnifiedWorkItem[] = assignments.map((a) => {
      const dueMs = new Date(a.due_at).getTime()
      const validDue = Number.isFinite(dueMs)
      const isDone = a.status === 'submitted' || a.status === 'completed'
      const isOverdue = !isDone && validDue && dueMs < nowMs
      return {
        key: `assignment:${a.id}`,
        id: a.id,
        kind: 'assignment',
        subjectId: a.subject_id,
        title: a.title,
        details: a.description,
        priority: a.priority,
        isDone,
        isOverdue,
        displayDue: formatLocalDateTimeDisplay(a.due_at),
        sortKey: validDue ? dueMs : null,
        referenceUrl: a.reference_url,
        assignmentStatus: a.status,
        raw: { kind: 'assignment', record: a },
      }
    })

    const taskItems: UnifiedWorkItem[] = tasks.map((t) => {
      const localDate = t.due_date ? parseLocalDate(t.due_date) : null
      // Due today remains Upcoming, not Overdue.
      const isOverdue = !t.is_completed && t.due_date !== null && t.due_date < todayIso
      return {
        key: `task:${t.id}`,
        id: t.id,
        kind: 'task',
        subjectId: t.subject_id,
        title: t.title,
        details: t.details,
        priority: t.priority,
        isDone: t.is_completed,
        isOverdue,
        displayDue: t.due_date ? formatLocalDateDisplay(t.due_date) : 'No due date',
        sortKey: localDate ? localDate.getTime() : null,
        referenceUrl: null,
        raw: { kind: 'task', record: t },
      }
    })

    return [...assignmentItems, ...taskItems]
  }, [assignments, tasks, nowMs, todayIso])

  const counts = useMemo(
    () => ({
      upcoming: allItems.filter((item) => !item.isDone && !item.isOverdue).length,
      overdue: allItems.filter((item) => !item.isDone && item.isOverdue).length,
      completed: allItems.filter((item) => item.isDone).length,
      all: allItems.length,
    }),
    [allItems],
  )

  const hasActiveFilters =
    typeFilter !== 'all' || subjectFilter !== 'all' || priorityFilter !== 'all'

  const filteredItems = useMemo(() => {
    const filtered = allItems.filter((item) => {
      if (tab === 'upcoming' && (item.isDone || item.isOverdue)) return false
      if (tab === 'overdue' && (item.isDone || !item.isOverdue)) return false
      if (tab === 'completed' && !item.isDone) return false
      if (typeFilter !== 'all' && item.kind !== typeFilter) return false
      if (subjectFilter === 'general' && item.subjectId !== null) return false
      if (
        subjectFilter !== 'all' &&
        subjectFilter !== 'general' &&
        item.subjectId !== subjectFilter
      ) {
        return false
      }
      if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false
      return true
    })

    return [...filtered].sort((a, b) => {
      if (tab === 'completed') {
        // Most recently due first; undated last
        if (a.sortKey === null && b.sortKey === null) return 0
        if (a.sortKey === null) return 1
        if (b.sortKey === null) return -1
        return b.sortKey - a.sortKey
      }
      if (tab === 'overdue') {
        // Oldest due first
        if (a.sortKey === null && b.sortKey === null) return 0
        if (a.sortKey === null) return 1
        if (b.sortKey === null) return -1
        return a.sortKey - b.sortKey
      }
      // Upcoming & All: soonest due first, undated last
      if (a.sortKey === null && b.sortKey === null) return 0
      if (a.sortKey === null) return 1
      if (b.sortKey === null) return -1
      return a.sortKey - b.sortKey
    })
  }, [allItems, tab, typeFilter, subjectFilter, priorityFilter])

  const clearFilters = () => {
    setTypeFilter('all')
    setSubjectFilter('all')
    setPriorityFilter('all')
  }

  const openCreate = () => {
    setEditingItem(null)
    setModalOpen(true)
  }

  const openEdit = (item: UnifiedWorkItem) => {
    setEditingItem(item.raw)
    setModalOpen(true)
  }

  const handleQuickToggle = async (item: UnifiedWorkItem) => {
    setActionError(null)
    setBusyKey(item.key)

    if (item.kind === 'assignment') {
      // Treat both submitted and completed as done.
      const nextStatus: AssignmentStatus = item.isDone ? 'not_started' : 'completed'
      const result = await updateAssignmentStatus(item.id, nextStatus)
      setBusyKey(null)
      if (result.error) setActionError(`Could not update assignment: ${result.error}`)
      return
    }

    const result = await toggleTaskCompleted(item.id, !item.isDone)
    setBusyKey(null)
    if (result.error) setActionError(`Could not update task: ${result.error}`)
  }

  const handleAssignmentStatusChange = async (id: string, status: AssignmentStatus) => {
    setActionError(null)
    setBusyKey(`assignment:${id}`)
    const result = await updateAssignmentStatus(id, status)
    setBusyKey(null)
    if (result.error) setActionError(`Could not update status: ${result.error}`)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteError(null)
    setDeleting(true)
    const result =
      deleteTarget.kind === 'assignment'
        ? await deleteAssignment(deleteTarget.id)
        : await deleteTask(deleteTarget.id)
    setDeleting(false)

    if (result.error) {
      setDeleteError(result.error)
      return
    }
    setDeleteTarget(null)
  }

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Tasks & Assignments"
        subtitle={
          activeSemester
            ? `${activeSemester.name} · Track deadlines, overdue work, and general semester to-dos`
            : 'Track upcoming deadlines, overdue work, and general semester to-dos'
        }
        actions={
          <Button
            variant="primary"
            icon="add_task"
            disabled={!activeSemester}
            onClick={openCreate}
          >
            {subjects.length === 0 ? 'Create Task' : 'Create Item'}
          </Button>
        }
      />

      {loadingSemesters ? (
        <GlassCard>
          <p className="text-[13px] text-[var(--vision-text-muted)]">Loading semester data...</p>
        </GlassCard>
      ) : !activeSemester ? (
        <GlassCard className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">No active semester</h2>
            <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
              Create and activate a semester in Settings to manage assignments and tasks.
            </p>
          </div>
          <Link to="/settings">
            <Button variant="primary" icon="settings">
              Open Settings
            </Button>
          </Link>
        </GlassCard>
      ) : (
        <GlassCard>
          {/* Status filter tabs & dropdown filters */}
          <div className="flex flex-col gap-4 border-b border-[var(--vision-glass-border-subtle)] pb-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="vision-no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:pb-0"
              role="tablist"
              aria-label="Task status filter"
            >
              {(
                [
                  ['upcoming', 'Upcoming'],
                  ['overdue', 'Overdue'],
                  ['completed', 'Completed'],
                  ['all', 'All'],
                ] as [StatusTab, string][]
              ).map(([key, label]) => (
                <Button
                  key={key}
                  role="tab"
                  aria-selected={tab === key}
                  size="sm"
                  variant={tab === key ? 'primary' : 'secondary'}
                  onClick={() => setTab(key)}
                >
                  {label}
                  <span className="vision-tabular ml-1 opacity-80">{counts[key]}</span>
                </Button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
              <Select
                aria-label="Filter by type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                className="h-9 text-[13px]"
              >
                <option value="all">All types</option>
                <option value="assignment">Assignments</option>
                <option value="task">Tasks</option>
              </Select>
              <Select
                aria-label="Filter by subject"
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="h-9 text-[13px]"
              >
                <option value="all">All subjects</option>
                <option value="general">General (no subject)</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code}
                  </option>
                ))}
              </Select>
              <Select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="h-9 text-[13px]"
              >
                <option value="all">All priorities</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </div>
          </div>

          {/* Independent section error banners */}
          {(sectionErrors.assignments || sectionErrors.tasks || actionError) && (
            <div className="mt-4 flex flex-col gap-2">
              {actionError && (
                <div
                  role="alert"
                  className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
                >
                  {actionError}
                </div>
              )}
              {sectionErrors.assignments && (
                <div
                  role="alert"
                  className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
                >
                  Could not load assignments: {sectionErrors.assignments}
                </div>
              )}
              {sectionErrors.tasks && (
                <div
                  role="alert"
                  className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
                >
                  Could not load tasks: {sectionErrors.tasks}
                </div>
              )}
            </div>
          )}

          {/* Compact rows */}
          <div className="mt-4 flex flex-col gap-2.5">
            {loading ? (
              <GlassRow className="py-6 text-center text-[13px] text-[var(--vision-text-muted)]">
                Loading assignments and tasks...
              </GlassRow>
            ) : allItems.length === 0 ? (
              <GlassRow className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="text-[13px] text-[var(--vision-text-muted)]">
                  No assignments or tasks in <strong>{activeSemester.name}</strong> yet.
                </p>
                <Button variant="primary" size="sm" icon="add_task" onClick={openCreate}>
                  {subjects.length === 0 ? 'Create your first task' : 'Create your first item'}
                </Button>
              </GlassRow>
            ) : filteredItems.length === 0 ? (
              <GlassRow className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="text-[13px] text-[var(--vision-text-muted)]">
                  No items match your filters.
                </p>
                {hasActiveFilters && (
                  <Button variant="secondary" size="sm" icon="filter_alt_off" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )}
              </GlassRow>
            ) : (
              filteredItems.map((item) => {
                const subject = item.subjectId ? subjectsById.get(item.subjectId) : undefined
                const safeHref = getSafeExternalHref(item.referenceUrl)
                const busy = busyKey === item.key

                return (
                  <GlassRow
                    key={item.key}
                    interactive
                    className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleQuickToggle(item)}
                        aria-label={
                          item.isDone
                            ? `Mark "${item.title}" incomplete`
                            : `Mark "${item.title}" completed`
                        }
                        className={`vision-focus-ring mt-0.5 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
                          item.isDone
                            ? 'border-[var(--vision-primary)] bg-[var(--vision-primary)] text-[var(--vision-on-primary)]'
                            : 'border-[var(--vision-glass-border)] bg-transparent text-transparent hover:border-[var(--vision-primary)]'
                        }`}
                      >
                        <Icon name="check" size={14} />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[14px] font-semibold ${
                              item.isDone
                                ? 'text-[var(--vision-text-muted)] line-through'
                                : 'text-[var(--vision-text)]'
                            }`}
                          >
                            {item.title}
                          </span>
                          <Badge tone="neutral">
                            {item.kind === 'assignment' ? 'Assignment' : 'Task'}
                          </Badge>
                          {item.kind === 'assignment' && item.assignmentStatus && (
                            <Badge tone={ASSIGNMENT_STATUS_META[item.assignmentStatus].tone}>
                              {ASSIGNMENT_STATUS_META[item.assignmentStatus].label}
                            </Badge>
                          )}
                          {item.isOverdue && !item.isDone && (
                            <Badge tone="error" icon="error">
                              Overdue
                            </Badge>
                          )}
                        </div>

                        {(subject || item.details) && (
                          <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
                            {subject && (
                              <span
                                className="vision-tabular mr-1.5 font-semibold"
                                style={{ color: subject.color }}
                              >
                                {subject.code}
                              </span>
                            )}
                            {item.details ?? ''}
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
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pl-9 md:shrink-0 md:pl-0">
                      <Badge tone={PRIORITY_TONE[item.priority]}>{item.priority}</Badge>
                      <span className="vision-tabular text-[12px] text-[var(--vision-text-secondary)]">
                        {item.displayDue}
                      </span>

                      {item.kind === 'assignment' && item.assignmentStatus && (
                        <select
                          aria-label={`Status for ${item.title}`}
                          value={item.assignmentStatus}
                          disabled={busy}
                          onChange={(e) =>
                            handleAssignmentStatusChange(
                              item.id,
                              e.target.value as AssignmentStatus,
                            )
                          }
                          className="vision-control h-8 cursor-pointer px-2 text-[12px]"
                        >
                          {ASSIGNMENT_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {ASSIGNMENT_STATUS_META[opt].label}
                            </option>
                          ))}
                        </select>
                      )}

                      <Button
                        variant="quiet"
                        size="sm"
                        icon="edit"
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.title}`}
                        className="px-2"
                      />
                      <Button
                        variant="quiet"
                        size="sm"
                        icon="delete"
                        onClick={() => {
                          setDeleteError(null)
                          setDeleteTarget(item)
                        }}
                        aria-label={`Delete ${item.title}`}
                        className="px-2 text-[var(--vision-error)] hover:bg-[var(--vision-error-soft)] hover:text-[var(--vision-error)]"
                      />
                    </div>
                  </GlassRow>
                )
              })
            )}
          </div>
        </GlassCard>
      )}

      {/* Create / Edit Modal */}
      <WorkItemModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        subjects={subjects}
        editingItem={editingItem}
        onCreateAssignment={createAssignment}
        onUpdateAssignment={updateAssignment}
        onCreateTask={createTask}
        onUpdateTask={updateTask}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title={deleteTarget?.kind === 'assignment' ? 'Delete Assignment?' : 'Delete Task?'}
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
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
            Permanently remove <strong>{deleteTarget?.title}</strong>?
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
    </div>
  )
}
