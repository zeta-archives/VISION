import { useMemo, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import {
  Badge,
  Button,
  GlassCard,
  GlassRow,
  Icon,
  Input,
  Modal,
  Select,
  Textarea,
  type BadgeTone,
} from '../components/ui'
import { getSubjectById, MOCK_SUBJECTS, MOCK_TASKS } from '../data/mockData'
import type { PriorityLevel } from '../types/vision'

type StatusTab = 'upcoming' | 'overdue' | 'completed' | 'all'

const PRIORITY_TONE: Record<PriorityLevel, BadgeTone> = {
  low: 'neutral',
  medium: 'tertiary',
  high: 'secondary',
}

export function TasksPage() {
  const [tab, setTab] = useState<StatusTab>('upcoming')
  const [subjectFilter, setSubjectFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [toggledDone, setToggledDone] = useState<Record<string, boolean>>({})

  const tasksWithState = useMemo(
    () =>
      MOCK_TASKS.map((task) => ({
        ...task,
        isCompleted: toggledDone[task.id] ?? task.isCompleted,
      })),
    [toggledDone],
  )

  const filteredTasks = useMemo(() => {
    return tasksWithState.filter((task) => {
      if (tab === 'upcoming' && (task.isCompleted || task.isOverdue)) return false
      if (tab === 'overdue' && (task.isCompleted || !task.isOverdue)) return false
      if (tab === 'completed' && !task.isCompleted) return false
      if (subjectFilter !== 'all' && task.subjectId !== subjectFilter) return false
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false
      return true
    })
  }, [tasksWithState, tab, subjectFilter, priorityFilter])

  const counts = {
    upcoming: tasksWithState.filter((t) => !t.isCompleted && !t.isOverdue).length,
    overdue: tasksWithState.filter((t) => !t.isCompleted && t.isOverdue).length,
    completed: tasksWithState.filter((t) => t.isCompleted).length,
    all: tasksWithState.length,
  }

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Tasks & Assignments"
        subtitle="Track upcoming deadlines, overdue work, and general semester to-dos"
        actions={
          <Button variant="primary" icon="add_task" onClick={() => setCreateOpen(true)}>
            Create Task
          </Button>
        }
      />

      <GlassCard>
        {/* Status filter tabs */}
        <div className="flex flex-col gap-4 border-b border-[var(--vision-glass-border-subtle)] pb-4 md:flex-row md:items-center md:justify-between">
          <div className="vision-no-scrollbar flex gap-2 overflow-x-auto pb-1 md:pb-0" role="tablist" aria-label="Task status filter">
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

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-center">
            <Select
              aria-label="Filter by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="h-9 text-[13px]"
            >
              <option value="all">All subjects</option>
              {MOCK_SUBJECTS.map((s) => (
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

        {/* Compact rows */}
        <div className="mt-4 flex flex-col gap-2.5">
          {filteredTasks.length === 0 ? (
            <GlassRow className="py-8 text-center text-[13px] text-[var(--vision-text-muted)]">
              No tasks match the current filter combination.
            </GlassRow>
          ) : (
            filteredTasks.map((task) => {
              const subject = getSubjectById(task.subjectId)
              return (
                <GlassRow
                  key={task.id}
                  interactive
                  className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setToggledDone((prev) => ({ ...prev, [task.id]: !task.isCompleted }))
                      }
                      aria-label={
                        task.isCompleted
                          ? `Mark "${task.title}" incomplete`
                          : `Mark "${task.title}" complete`
                      }
                      className={`vision-focus-ring mt-0.5 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                        task.isCompleted
                          ? 'border-[var(--vision-primary)] bg-[var(--vision-primary)] text-[var(--vision-on-primary)]'
                          : 'border-[var(--vision-glass-border)] bg-transparent text-transparent hover:border-[var(--vision-primary)]'
                      }`}
                    >
                      <Icon name="check" size={14} />
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[14px] font-semibold ${
                            task.isCompleted
                              ? 'text-[var(--vision-text-muted)] line-through'
                              : 'text-[var(--vision-text)]'
                          }`}
                        >
                          {task.title}
                        </span>
                        <Badge tone="neutral">{task.kind === 'assignment' ? 'Assignment' : 'Task'}</Badge>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
                        {subject ? `${subject.code} · ` : ''}
                        {task.details}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pl-9 sm:shrink-0 sm:pl-0">
                    {task.isOverdue && !task.isCompleted && (
                      <Badge tone="error" icon="error">
                        Overdue
                      </Badge>
                    )}
                    <Badge tone={PRIORITY_TONE[task.priority]}>{task.priority}</Badge>
                    <span className="vision-tabular text-[12px] text-[var(--vision-text-secondary)]">
                      {task.displayDue}
                    </span>
                  </div>
                </GlassRow>
              )
            })
          )}
        </div>
      </GlassCard>

      {/* Create Task stub modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Task or Assignment"
        description="UI preview — tasks persist to Supabase in Phase 3."
        footer={
          <>
            <Button variant="quiet" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" icon="add_task" onClick={() => setCreateOpen(false)}>
              Save preview
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input label="Title" placeholder="e.g., Operating Systems Assignment 2" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select label="Type" defaultValue="assignment">
              <option value="assignment">Assignment</option>
              <option value="task">General task</option>
            </Select>
            <Select label="Subject (optional)" defaultValue={MOCK_SUBJECTS[0].id}>
              <option value="">None (general)</option>
              {MOCK_SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Due date" type="date" defaultValue="2026-12-28" />
            <Select label="Priority" defaultValue="medium">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </div>
          <Textarea label="Details (optional)" placeholder="Instructions, checklist, or reference link" />
        </div>
      </Modal>
    </div>
  )
}
