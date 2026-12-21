import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  aggregateCalendarEntries,
  buildMonthGrid,
  buildWeekDates,
  formatMonthHeading,
  getMonthPrefix,
  type UnifiedCalendarEntry,
} from '../components/calendar/calendarHelpers'
import { CalendarEventModal } from '../components/calendar/CalendarEventModal'
import { PageHeader } from '../components/layout/PageHeader'
import {
  Badge,
  Button,
  GlassCard,
  GlassRow,
  Icon,
  Modal,
  type BadgeTone,
} from '../components/ui'
import { useAcademic } from '../contexts/AcademicContext'
import { useAcademicsData } from '../hooks/useAcademicsData'
import { useCalendarEvents } from '../hooks/useCalendarEvents'
import { useTasksData } from '../hooks/useTasksData'
import type { CalendarEvent, CalendarItemCategory } from '../types/academic'
import {
  formatLocalDateDisplay,
  formatLocalDateISO,
  getTodayLocalISO,
  parseLocalDate,
} from '../utils/lectureGenerator'

type CalendarView = 'month' | 'week' | 'agenda'

const CATEGORY_META: Record<
  CalendarItemCategory,
  { label: string; plural: string; tone: BadgeTone; icon: string; dotVar: string }
> = {
  lecture: {
    label: 'Lecture',
    plural: 'Lectures',
    tone: 'primary',
    icon: 'school',
    dotVar: 'var(--vision-primary)',
  },
  assignment: {
    label: 'Assignment',
    plural: 'Assignments',
    tone: 'secondary',
    icon: 'assignment',
    dotVar: 'var(--vision-secondary)',
  },
  task: {
    label: 'Task',
    plural: 'Tasks',
    tone: 'neutral',
    icon: 'task_alt',
    dotVar: 'var(--vision-text-secondary)',
  },
  exam: {
    label: 'Exam',
    plural: 'Exams',
    tone: 'error',
    icon: 'quiz',
    dotVar: 'var(--vision-error)',
  },
  revision: {
    label: 'Revision',
    plural: 'Revisions',
    tone: 'tertiary',
    icon: 'replay',
    dotVar: 'var(--vision-tertiary)',
  },
  holiday: {
    label: 'Holiday',
    plural: 'Holidays',
    tone: 'neutral',
    icon: 'beach_access',
    dotVar: 'var(--vision-text-muted)',
  },
  event: {
    label: 'Event',
    plural: 'Events',
    tone: 'tertiary',
    icon: 'event',
    dotVar: 'var(--vision-tertiary)',
  },
  milestone: {
    label: 'Milestone',
    plural: 'Milestones',
    tone: 'primary',
    icon: 'flag',
    dotVar: 'var(--vision-primary)',
  },
}

const ALL_CATEGORIES: CalendarItemCategory[] = [
  'lecture',
  'assignment',
  'task',
  'exam',
  'revision',
  'holiday',
  'event',
  'milestone',
]

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const SOURCE_LINK_LABELS: Partial<Record<UnifiedCalendarEntry['source'], string>> = {
  lecture: 'Open Attendance',
  assignment: 'Open Tasks',
  task: 'Open Tasks',
  revision: 'Open Academics',
  assessment: 'Open Academics',
  holiday: 'Open Settings',
  milestone: 'Open Settings',
}

export function CalendarPage() {
  const {
    activeSemester,
    subjects,
    holidays,
    lectures,
    loadingSemesters,
    sectionErrors: academicErrors,
  } = useAcademic()
  const { topics, revisions, assessments, sectionErrors: academicsErrors } = useAcademicsData()
  const { assignments, tasks, sectionErrors: tasksErrors } = useTasksData()
  const {
    events: customEvents,
    error: eventsError,
    createEvent,
    updateEvent,
    toggleEventCompleted,
    deleteEvent,
  } = useCalendarEvents()

  // Compute local today inside component.
  const todayIso = getTodayLocalISO()
  const todayDate = parseLocalDate(todayIso) ?? new Date()

  const [view, setView] = useState<CalendarView>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'agenda' : 'month',
  )
  const [activeCategories, setActiveCategories] = useState<Set<CalendarItemCategory>>(
    () => new Set(ALL_CATEGORIES),
  )
  const [selectedDate, setSelectedDate] = useState<string>(todayIso)
  const [viewYear, setViewYear] = useState<number>(todayDate.getFullYear())
  const [viewMonth, setViewMonth] = useState<number>(todayDate.getMonth())

  // Custom event modal state
  const [eventModalOpen, setEventModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [panelError, setPanelError] = useState<string | null>(null)
  const [togglingEventId, setTogglingEventId] = useState<string | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)')
    const onChange = () => {
      if (mq.matches) {
        setView('agenda')
      }
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const allEntries = useMemo(
    () =>
      aggregateCalendarEntries({
        activeSemester,
        subjects,
        holidays,
        lectures,
        assignments,
        tasks,
        revisions,
        topics,
        assessments,
        customEvents,
      }),
    [
      activeSemester,
      subjects,
      holidays,
      lectures,
      assignments,
      tasks,
      revisions,
      topics,
      assessments,
      customEvents,
    ],
  )

  const filteredEntries = useMemo(
    () => allEntries.filter((entry) => activeCategories.has(entry.filterCategory)),
    [allEntries, activeCategories],
  )

  const entriesByDate = useMemo(() => {
    const map = new Map<string, UnifiedCalendarEntry[]>()
    for (const entry of filteredEntries) {
      const list = map.get(entry.date) ?? []
      list.push(entry)
      map.set(entry.date, list)
    }
    return map
  }, [filteredEntries])

  const monthCells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth])
  const weekDates = useMemo(() => buildWeekDates(selectedDate), [selectedDate])
  const monthPrefix = getMonthPrefix(viewYear, viewMonth)
  const monthHeading = formatMonthHeading(viewYear, viewMonth)

  // Agenda groups strictly across the currently viewed month (dates with >= 1 matching entry).
  const agendaGroups = useMemo(() => {
    const map = new Map<string, UnifiedCalendarEntry[]>()
    for (const entry of filteredEntries) {
      if (!entry.date.startsWith(`${monthPrefix}-`)) continue
      const list = map.get(entry.date) ?? []
      list.push(entry)
      map.set(entry.date, list)
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [filteredEntries, monthPrefix])

  const selectedDayEntries = entriesByDate.get(selectedDate) ?? []

  // Navigation helpers
  const goToToday = () => {
    const now = getTodayLocalISO()
    const d = parseLocalDate(now) ?? new Date()
    setSelectedDate(now)
    setViewYear(d.getFullYear())
    setViewMonth(d.getMonth())
  }

  const stepPeriod = (direction: -1 | 1) => {
    if (view === 'week') {
      const anchor = parseLocalDate(selectedDate) ?? new Date()
      const next = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + direction * 7)
      setSelectedDate(formatLocalDateISO(next))
      setViewYear(next.getFullYear())
      setViewMonth(next.getMonth())
      return
    }
    const nextMonth = new Date(viewYear, viewMonth + direction, 1)
    setViewYear(nextMonth.getFullYear())
    setViewMonth(nextMonth.getMonth())
  }

  const selectDate = (iso: string) => {
    setSelectedDate(iso)
    const parsed = parseLocalDate(iso)
    if (parsed && (parsed.getFullYear() !== viewYear || parsed.getMonth() !== viewMonth)) {
      setViewYear(parsed.getFullYear())
      setViewMonth(parsed.getMonth())
    }
  }

  const toggleCategory = (category: CalendarItemCategory) => {
    setActiveCategories((prev) => {
      const next = new Set(prev)
      if (next.has(category)) next.delete(category)
      else next.add(category)
      return next
    })
  }

  const openCreateEvent = () => {
    setEditingEvent(null)
    setEventModalOpen(true)
  }

  const openEditEvent = (ev: CalendarEvent) => {
    setEditingEvent(ev)
    setEventModalOpen(true)
  }

  const handleToggleEvent = async (ev: CalendarEvent) => {
    setPanelError(null)
    setTogglingEventId(ev.id)
    const result = await toggleEventCompleted(ev.id, !ev.is_completed)
    setTogglingEventId(null)
    if (result.error) {
      setPanelError(`Could not update event: ${result.error}`)
    }
  }

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return
    setDeleteError(null)
    setDeleting(true)
    const result = await deleteEvent(deleteTarget.id)
    setDeleting(false)
    if (result.error) {
      setDeleteError(result.error)
      return
    }
    setDeleteTarget(null)
  }

  // Independent source error list (none blank out the rest of the calendar)
  const sourceErrors = [
    eventsError && `Custom events: ${eventsError}`,
    academicErrors.lectures && `Lectures: ${academicErrors.lectures}`,
    academicErrors.holidays && `Holidays: ${academicErrors.holidays}`,
    tasksErrors.assignments && `Assignments: ${tasksErrors.assignments}`,
    tasksErrors.tasks && `Tasks: ${tasksErrors.tasks}`,
    academicsErrors.revisions && `Revisions: ${academicsErrors.revisions}`,
    academicsErrors.assessments && `Assessments: ${academicsErrors.assessments}`,
  ].filter(Boolean) as string[]

  const weekHeading =
    weekDates.length === 7
      ? `${formatLocalDateDisplay(weekDates[0])} – ${formatLocalDateDisplay(weekDates[6])}`
      : ''

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Calendar"
        subtitle={
          activeSemester
            ? `${activeSemester.name} · ${monthHeading}`
            : `${monthHeading} · Lectures, deadlines, exams, revisions, holidays, and events`
        }
        actions={
          <>
            <Button
              variant="primary"
              size="sm"
              icon="add"
              disabled={!activeSemester}
              onClick={openCreateEvent}
            >
              Add Event
            </Button>
            <div
              className="inline-flex rounded-full border border-[var(--vision-glass-border)] bg-[var(--vision-glass-row)] p-1"
              role="group"
              aria-label="Calendar view mode"
            >
              {(['month', 'week', 'agenda'] as CalendarView[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setView(mode)}
                  className={`vision-focus-ring cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold capitalize transition-colors ${
                    view === mode
                      ? 'bg-[var(--vision-primary)] text-[var(--vision-on-primary)]'
                      : 'text-[var(--vision-text-secondary)] hover:text-[var(--vision-text)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </>
        }
      />

      {loadingSemesters ? (
        <GlassCard>
          <p className="text-[13px] text-[var(--vision-text-muted)]">Loading semester calendar...</p>
        </GlassCard>
      ) : !activeSemester ? (
        <GlassCard className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">No active semester</h2>
            <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
              Create and activate a semester in Settings to view your unified academic calendar and add custom events.
            </p>
          </div>
          <Link to="/settings">
            <Button variant="primary" icon="settings">
              Open Settings
            </Button>
          </Link>
        </GlassCard>
      ) : (
        <>
          {sourceErrors.length > 0 && (
            <div
              role="alert"
              className="vision-glass-row flex flex-col gap-1 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-4 py-3 text-[12px] text-[var(--vision-error)]"
            >
              {sourceErrors.map((msg) => (
                <span key={msg}>{msg}</span>
              ))}
            </div>
          )}

          {/* Category filter chips */}
          <div
            className="vision-no-scrollbar flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="Filter calendar categories"
          >
            {ALL_CATEGORIES.map((category) => {
              const meta = CATEGORY_META[category]
              const isOn = activeCategories.has(category)
              return (
                <Button
                  key={category}
                  size="sm"
                  variant={isOn ? 'secondary' : 'quiet'}
                  icon={meta.icon}
                  onClick={() => toggleCategory(category)}
                  aria-pressed={isOn}
                  className={
                    isOn
                      ? 'border-[var(--vision-primary-border)] text-[var(--vision-text)]'
                      : 'opacity-55'
                  }
                >
                  {meta.plural}
                </Button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Main calendar surface */}
            <GlassCard className="lg:col-span-8">
              {/* Navigation toolbar */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                  {view === 'week' ? weekHeading : monthHeading}
                </h2>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon="chevron_left"
                    onClick={() => stepPeriod(-1)}
                    aria-label={view === 'week' ? 'Previous week' : 'Previous month'}
                    className="px-2.5"
                  />
                  <Button variant="secondary" size="sm" onClick={goToToday}>
                    Today
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon="chevron_right"
                    onClick={() => stepPeriod(1)}
                    aria-label={view === 'week' ? 'Next week' : 'Next month'}
                    className="px-2.5"
                  />
                </div>
              </div>

              {/* Month view (collapses lectures into one summary chip per day) */}
              {view === 'month' && (
                <div>
                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--vision-text-muted)]">
                    {WEEKDAY_LABELS.map((day) => (
                      <div key={day} className="py-1.5">
                        {day}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                    {monthCells.map((cell) => {
                      const dayItems = entriesByDate.get(cell.iso) ?? []
                      const dayLectures = dayItems.filter((i) => i.source === 'lecture')
                      const nonLectures = dayItems.filter((i) => i.source !== 'lecture')

                      // Build compact chips: up to 1 collapsed lecture chip + non-lecture items
                      const chips: { key: string; text: string; color: string }[] = []
                      if (dayLectures.length > 0) {
                        const marked = dayLectures.filter((l) => l.lectureStatus !== 'pending').length
                        chips.push({
                          key: 'lec-summary',
                          text:
                            marked > 0
                              ? `${marked}/${dayLectures.length} lec`
                              : `${dayLectures.length} lec`,
                          color: 'var(--vision-primary)',
                        })
                      }
                      for (const item of nonLectures) {
                        chips.push({
                          key: item.id,
                          text: item.title,
                          color: item.accentColor ?? CATEGORY_META[item.filterCategory].dotVar,
                        })
                      }

                      const visibleChips = chips.slice(0, 2)
                      const overflowCount = Math.max(0, chips.length - visibleChips.length)
                      const isSelected = cell.iso === selectedDate
                      const isToday = cell.iso === todayIso

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          onClick={() => selectDate(cell.iso)}
                          aria-label={`Select ${cell.iso}, ${dayItems.length} items`}
                          aria-pressed={isSelected}
                          className={`vision-focus-ring flex min-h-[70px] cursor-pointer flex-col items-start justify-between rounded-[12px] border p-1.5 text-left transition-colors sm:min-h-[88px] sm:p-2 ${
                            isSelected
                              ? 'border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)]'
                              : isToday
                                ? 'border-[var(--vision-tertiary-border)] bg-[var(--vision-tertiary-soft)]'
                                : 'border-[var(--vision-glass-border-subtle)] bg-[var(--vision-glass-row)] hover:bg-[var(--vision-glass-row-hover)]'
                          } ${!cell.inCurrentMonth ? 'opacity-45' : ''}`}
                        >
                          <span
                            className={`vision-tabular text-[11px] font-semibold sm:text-[12px] ${
                              isSelected
                                ? 'text-[var(--vision-primary)]'
                                : isToday
                                  ? 'text-[var(--vision-tertiary)]'
                                  : 'text-[var(--vision-text)]'
                            }`}
                          >
                            {cell.day}
                          </span>
                          {chips.length > 0 && (
                            <div className="mt-1 flex w-full flex-col gap-0.5">
                              {visibleChips.map((chip) => (
                                <div
                                  key={chip.key}
                                  className="flex w-full items-center gap-1 overflow-hidden rounded px-1 py-0.5 text-[10px] leading-tight text-[var(--vision-text)]"
                                  style={{ backgroundColor: 'rgba(0,0,0,0.18)' }}
                                >
                                  <span
                                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: chip.color }}
                                    aria-hidden="true"
                                  />
                                  <span className="truncate">{chip.text}</span>
                                </div>
                              ))}
                              {overflowCount > 0 && (
                                <span className="vision-tabular px-1 text-[10px] font-semibold text-[var(--vision-text-muted)]">
                                  +{overflowCount} more
                                </span>
                              )}
                            </div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Week view (shows every individual entry including lectures) */}
              {view === 'week' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {weekDates.map((iso) => {
                    const items = entriesByDate.get(iso) ?? []
                    const isSelected = iso === selectedDate
                    const isToday = iso === todayIso
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => selectDate(iso)}
                        className={`vision-focus-ring flex cursor-pointer flex-col gap-2 rounded-[14px] border p-3 text-left transition-colors ${
                          isSelected
                            ? 'border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)]'
                            : isToday
                              ? 'border-[var(--vision-tertiary-border)] bg-[var(--vision-tertiary-soft)]'
                              : 'border-[var(--vision-glass-border-subtle)] bg-[var(--vision-glass-row)] hover:bg-[var(--vision-glass-row-hover)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold text-[var(--vision-text)]">
                            {formatLocalDateDisplay(iso)}
                          </span>
                          <span className="vision-tabular shrink-0 text-[11px] text-[var(--vision-text-muted)]">
                            {items.length} {items.length === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                        {items.length === 0 ? (
                          <span className="text-[12px] text-[var(--vision-text-muted)]">
                            No matching items
                          </span>
                        ) : (
                          <div className="flex flex-col gap-1">
                            {items.slice(0, 5).map((ev) => (
                              <div
                                key={ev.id}
                                className="flex items-center gap-1.5 truncate text-[12px] text-[var(--vision-text-secondary)]"
                              >
                                <span
                                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor:
                                      ev.accentColor ?? CATEGORY_META[ev.filterCategory].dotVar,
                                  }}
                                  aria-hidden="true"
                                />
                                <span className="truncate">
                                  {ev.startTime ? `${ev.startTime} · ` : ''}
                                  {ev.title}
                                </span>
                              </div>
                            ))}
                            {items.length > 5 && (
                              <span className="vision-tabular text-[11px] font-semibold text-[var(--vision-text-muted)]">
                                +{items.length - 5} more
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Agenda view (only dates with >= 1 matching entry in current viewed month) */}
              {view === 'agenda' && (
                <div className="flex flex-col gap-4">
                  {agendaGroups.length === 0 ? (
                    <GlassRow className="py-8 text-center text-[13px] text-[var(--vision-text-muted)]">
                      No items this month match your selected categories.
                    </GlassRow>
                  ) : (
                    agendaGroups.map(([dateIso, items]) => (
                      <div key={dateIso} className="flex flex-col gap-2">
                        <div className="vision-tabular text-[12px] font-semibold tracking-[0.04em] text-[var(--vision-text-muted)] uppercase">
                          {formatLocalDateDisplay(dateIso)}
                          {dateIso === todayIso ? ' · Today' : ''}
                        </div>
                        {items.map((ev) => {
                          const meta = CATEGORY_META[ev.filterCategory]
                          const isSelected = ev.date === selectedDate
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => setSelectedDate(ev.date)}
                              className={`vision-focus-ring vision-glass-row vision-glass-row-interactive flex w-full cursor-pointer flex-col gap-1.5 px-3.5 py-2.5 text-left sm:flex-row sm:items-center sm:justify-between ${
                                isSelected
                                  ? 'border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)]'
                                  : ''
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  {ev.startTime && (
                                    <span className="vision-tabular text-[11px] font-semibold text-[var(--vision-text-muted)]">
                                      {ev.startTime}
                                      {ev.endTime ? `–${ev.endTime}` : ''}
                                    </span>
                                  )}
                                  <Badge tone={meta.tone} icon={meta.icon}>
                                    {ev.label}
                                  </Badge>
                                </div>
                                <div
                                  className={`mt-1 text-[14px] font-semibold ${
                                    ev.isCompleted && ev.source !== 'lecture'
                                      ? 'text-[var(--vision-text-muted)] line-through'
                                      : 'text-[var(--vision-text)]'
                                  }`}
                                >
                                  {ev.title}
                                </div>
                                {ev.subtitle && (
                                  <div className="text-[12px] text-[var(--vision-text-muted)]">
                                    {ev.subtitle}
                                  </div>
                                )}
                              </div>
                              <Icon
                                name="chevron_right"
                                size={18}
                                className="hidden text-[var(--vision-text-muted)] sm:inline-flex"
                              />
                            </button>
                          )
                        })}
                      </div>
                    ))
                  )}
                </div>
              )}
            </GlassCard>

            {/* Selected-Day Detail Panel (always accessible below grid on mobile) */}
            <GlassCard className="lg:col-span-4">
              <div className="mb-4 flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold tracking-[0.04em] text-[var(--vision-text-muted)] uppercase">
                    Day Details
                  </div>
                  <h2 className="mt-1 text-[18px] font-bold text-[var(--vision-text)]">
                    {formatLocalDateDisplay(selectedDate)}
                  </h2>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon="add"
                  onClick={openCreateEvent}
                  aria-label="Add event on selected date"
                >
                  Event
                </Button>
              </div>

              {panelError && (
                <div
                  role="alert"
                  className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[12px] text-[var(--vision-error)]"
                >
                  {panelError}
                </div>
              )}

              {selectedDayEntries.length === 0 ? (
                <GlassRow className="flex flex-col items-start gap-2 text-[13px] text-[var(--vision-text-muted)]">
                  <span>No items match your active filters for this date.</span>
                  <Button variant="secondary" size="sm" icon="add" onClick={openCreateEvent}>
                    Add custom event
                  </Button>
                </GlassRow>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {selectedDayEntries.map((ev) => {
                    const meta = CATEGORY_META[ev.filterCategory]
                    const linkLabel = SOURCE_LINK_LABELS[ev.source]
                    const rawEvent = ev.rawEvent

                    return (
                      <GlassRow key={ev.id} className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge tone={meta.tone} icon={meta.icon}>
                            {ev.label}
                          </Badge>
                          {ev.startTime && (
                            <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                              {ev.startTime}
                              {ev.endTime ? `–${ev.endTime}` : ''}
                            </span>
                          )}
                        </div>

                        <div
                          className={`text-[14px] font-semibold leading-snug break-words ${
                            ev.isCompleted && ev.source !== 'lecture'
                              ? 'text-[var(--vision-text-muted)] line-through'
                              : 'text-[var(--vision-text)]'
                          }`}
                        >
                          {ev.title}
                        </div>

                        {ev.subtitle && (
                          <div className="text-[12px] text-[var(--vision-text-secondary)]">
                            {ev.subtitle}
                          </div>
                        )}
                        {ev.description && (
                          <p className="text-[12px] text-[var(--vision-text-muted)]">
                            {ev.description}
                          </p>
                        )}

                        {rawEvent ? (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <Button
                              size="sm"
                              variant={rawEvent.is_completed ? 'secondary' : 'quiet'}
                              icon="check"
                              disabled={togglingEventId === rawEvent.id}
                              onClick={() => handleToggleEvent(rawEvent)}
                            >
                              {rawEvent.is_completed ? 'Done' : 'Mark done'}
                            </Button>
                            <Button
                              size="sm"
                              variant="quiet"
                              icon="edit"
                              onClick={() => openEditEvent(rawEvent)}
                              aria-label={`Edit ${rawEvent.title}`}
                              className="px-2"
                            />
                            <Button
                              size="sm"
                              variant="quiet"
                              icon="delete"
                              onClick={() => {
                                setDeleteError(null)
                                setDeleteTarget(rawEvent)
                              }}
                              aria-label={`Delete ${rawEvent.title}`}
                              className="px-2 text-[var(--vision-error)] hover:bg-[var(--vision-error-soft)] hover:text-[var(--vision-error)]"
                            />
                          </div>
                        ) : linkLabel ? (
                          <Link
                            to={ev.linkTo}
                            className="vision-focus-ring inline-flex w-fit items-center gap-1 rounded pt-0.5 text-[12px] font-semibold text-[var(--vision-primary)] hover:underline"
                          >
                            {linkLabel}
                            <Icon name="arrow_forward" size={14} />
                          </Link>
                        ) : null}
                      </GlassRow>
                    )
                  })}
                </div>
              )}
            </GlassCard>
          </div>
        </>
      )}

      {/* Create / Edit Custom Event Modal */}
      <CalendarEventModal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        defaultDate={selectedDate}
        editingEvent={editingEvent}
        onCreateEvent={createEvent}
        onUpdateEvent={updateEvent}
      />

      {/* Delete Custom Event Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Event?"
        footer={
          <>
            <Button variant="quiet" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              icon="delete"
              disabled={deleting}
              onClick={handleDeleteEvent}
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
