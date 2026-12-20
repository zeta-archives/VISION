import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { Badge, Button, GlassCard, GlassRow, Icon, type BadgeTone } from '../components/ui'
import { getSubjectById, MOCK_CALENDAR_EVENTS, TODAY_ISO } from '../data/mockData'
import type { CalendarCategory } from '../types/vision'

type CalendarView = 'month' | 'week' | 'agenda'

const CATEGORY_META: Record<CalendarCategory, { label: string; plural: string; tone: BadgeTone; icon: string }> = {
  lecture: { label: 'Lecture', plural: 'Lectures', tone: 'primary', icon: 'school' },
  assignment: { label: 'Assignment', plural: 'Assignments', tone: 'secondary', icon: 'assignment' },
  exam: { label: 'Exam', plural: 'Exams', tone: 'error', icon: 'quiz' },
  revision: { label: 'Revision', plural: 'Revisions', tone: 'tertiary', icon: 'replay' },
  holiday: { label: 'Holiday', plural: 'Holidays', tone: 'neutral', icon: 'beach_access' },
  event: { label: 'Event', plural: 'Events', tone: 'tertiary', icon: 'event' },
}

const ALL_CATEGORIES: CalendarCategory[] = [
  'lecture',
  'assignment',
  'exam',
  'revision',
  'holiday',
  'event',
]

// December 2026 starts on Tuesday (index 1 with Mon=0) and has 31 days
const DEC_2026_DAYS = Array.from({ length: 31 }, (_, i) => {
  const day = i + 1
  return {
    day,
    iso: `2026-12-${String(day).padStart(2, '0')}`,
  }
})

const WEEK_21_27 = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']
const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CalendarPage() {
  const [view, setView] = useState<CalendarView>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'agenda' : 'month',
  )
  const [activeCategories, setActiveCategories] = useState<Set<CalendarCategory>>(
    () => new Set(ALL_CATEGORIES),
  )
  const [selectedDate, setSelectedDate] = useState<string>(TODAY_ISO)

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

  const toggleCategory = (category: CalendarCategory) => {
    setActiveCategories((prev) => {
      const next = new Set(prev)
      if (next.has(category)) {
        next.delete(category)
      } else {
        next.add(category)
      }
      return next
    })
  }

  const filteredEvents = useMemo(
    () => MOCK_CALENDAR_EVENTS.filter((event) => activeCategories.has(event.category)),
    [activeCategories],
  )

  const eventsByDate = useMemo(() => {
    const map = new Map<string, typeof filteredEvents>()
    for (const ev of filteredEvents) {
      const list = map.get(ev.date) ?? []
      list.push(ev)
      map.set(ev.date, list)
    }
    return map
  }, [filteredEvents])

  const selectedDayEvents = eventsByDate.get(selectedDate) ?? []

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Calendar"
        subtitle="December 2026 · Lectures, deadlines, exams, revisions, holidays, and events"
        actions={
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
                className={`vision-focus-ring cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-semibold capitalize transition-colors ${
                  view === mode
                    ? 'bg-[var(--vision-primary)] text-[var(--vision-on-primary)]'
                    : 'text-[var(--vision-text-secondary)] hover:text-[var(--vision-text)]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        }
      />

      {/* Category filter chips */}
      <div className="vision-no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter calendar categories">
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
              className={isOn ? 'border-[var(--vision-primary-border)] text-[var(--vision-text)]' : 'opacity-60'}
            >
              {meta.plural}
            </Button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main calendar surface */}
        <GlassCard className="lg:col-span-8">
          {view === 'month' && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[18px] font-bold text-[var(--vision-text)]">December 2026</h2>
                <span className="vision-tabular text-[12px] text-[var(--vision-text-muted)]">
                  Click any date to inspect
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[var(--vision-text-muted)]">
                {WEEKDAY_LABELS.map((day) => (
                  <div key={day} className="py-1.5">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {/* Leading blank cell so Dec 1 aligns to Tuesday */}
                <div className="h-16 sm:h-20" aria-hidden="true" />
                {DEC_2026_DAYS.map(({ day, iso }) => {
                  const dayEvents = eventsByDate.get(iso) ?? []
                  const isSelected = iso === selectedDate
                  const isToday = iso === TODAY_ISO
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDate(iso)}
                      aria-label={`Select ${iso}, ${dayEvents.length} items`}
                      aria-pressed={isSelected}
                      className={`vision-focus-ring flex h-16 cursor-pointer flex-col items-start justify-between rounded-[12px] border p-1.5 text-left transition-colors sm:h-20 sm:p-2 ${
                        isSelected
                          ? 'border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)]'
                          : isToday
                            ? 'border-[var(--vision-tertiary-border)] bg-[var(--vision-tertiary-soft)]'
                            : 'border-[var(--vision-glass-border-subtle)] bg-[var(--vision-glass-row)] hover:bg-[var(--vision-glass-row-hover)]'
                      }`}
                    >
                      <span
                        className={`vision-tabular text-[12px] font-semibold ${
                          isSelected
                            ? 'text-[var(--vision-primary)]'
                            : isToday
                              ? 'text-[var(--vision-tertiary)]'
                              : 'text-[var(--vision-text)]'
                        }`}
                      >
                        {day}
                      </span>
                      {dayEvents.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {dayEvents.slice(0, 3).map((ev) => (
                            <span
                              key={ev.id}
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor:
                                  ev.category === 'exam'
                                    ? 'var(--vision-error)'
                                    : ev.category === 'assignment'
                                      ? 'var(--vision-secondary)'
                                      : ev.category === 'revision'
                                        ? 'var(--vision-tertiary)'
                                        : 'var(--vision-primary)',
                              }}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {view === 'week' && (
            <div className="flex flex-col gap-3">
              <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                Week of 21 – 27 Dec 2026
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {WEEK_21_27.map((iso, index) => {
                  const items = eventsByDate.get(iso) ?? []
                  const isSelected = iso === selectedDate
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDate(iso)}
                      className={`vision-focus-ring flex cursor-pointer flex-col gap-2 rounded-[14px] border p-3 text-left transition-colors ${
                        isSelected
                          ? 'border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)]'
                          : 'border-[var(--vision-glass-border-subtle)] bg-[var(--vision-glass-row)] hover:bg-[var(--vision-glass-row-hover)]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-bold text-[var(--vision-text)]">
                          {WEEKDAY_LABELS[index]} · {iso.slice(8)} Dec
                        </span>
                        <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                          {items.length} items
                        </span>
                      </div>
                      {items.length === 0 ? (
                        <span className="text-[12px] text-[var(--vision-text-muted)]">No matching events</span>
                      ) : (
                        <div className="flex flex-col gap-1">
                          {items.map((ev) => (
                            <div key={ev.id} className="truncate text-[12px] text-[var(--vision-text-secondary)]">
                              {ev.startTime ? `${ev.startTime} · ` : ''}
                              {ev.title}
                            </div>
                          ))}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {view === 'agenda' && (
            <div className="flex flex-col gap-3">
              <h2 className="text-[18px] font-bold text-[var(--vision-text)]">Upcoming Agenda</h2>
              {filteredEvents.length === 0 ? (
                <GlassRow className="text-center text-[13px] text-[var(--vision-text-muted)]">
                  No categories selected. Enable at least one filter chip above.
                </GlassRow>
              ) : (
                filteredEvents.map((ev) => {
                  const meta = CATEGORY_META[ev.category]
                  const isSelected = ev.date === selectedDate
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedDate(ev.date)}
                      className={`vision-focus-ring vision-glass-row vision-glass-row-interactive flex w-full cursor-pointer flex-col gap-2 px-3.5 py-3 text-left sm:flex-row sm:items-center sm:justify-between ${
                        isSelected ? 'border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="vision-tabular text-[11px] font-semibold text-[var(--vision-text-muted)]">
                            {ev.date}
                            {ev.startTime ? ` · ${ev.startTime}` : ''}
                          </span>
                          <Badge tone={meta.tone} icon={meta.icon}>
                            {meta.label}
                          </Badge>
                        </div>
                        <div className="mt-1 text-[14px] font-semibold text-[var(--vision-text)]">
                          {ev.title}
                        </div>
                        <div className="text-[12px] text-[var(--vision-text-muted)]">
                          {ev.description}
                        </div>
                      </div>
                      <Icon name="chevron_right" size={18} className="hidden text-[var(--vision-text-muted)] sm:inline-flex" />
                    </button>
                  )
                })
              )}
            </div>
          )}
        </GlassCard>

        {/* Day detail panel */}
        <GlassCard className="lg:col-span-4">
          <div className="mb-4">
            <div className="text-[11px] font-semibold tracking-[0.04em] text-[var(--vision-text-muted)] uppercase">
              Day Details
            </div>
            <h2 className="vision-tabular mt-1 text-[20px] font-bold text-[var(--vision-text)]">
              {selectedDate}
            </h2>
          </div>

          {selectedDayEvents.length === 0 ? (
            <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
              No scheduled items match your active filters for this date.
            </GlassRow>
          ) : (
            <div className="flex flex-col gap-2.5">
              {selectedDayEvents.map((ev) => {
                const meta = CATEGORY_META[ev.category]
                const subject = ev.subjectId ? getSubjectById(ev.subjectId) : undefined
                return (
                  <GlassRow key={ev.id} className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={meta.tone} icon={meta.icon}>
                        {meta.label}
                      </Badge>
                      {ev.startTime && (
                        <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                          {ev.startTime}
                          {ev.endTime ? `–${ev.endTime}` : ''}
                        </span>
                      )}
                    </div>
                    <div className="text-[14px] font-semibold text-[var(--vision-text)]">
                      {ev.title}
                    </div>
                    {subject && (
                      <div className="vision-tabular text-[11px] font-medium text-[var(--vision-text-secondary)]">
                        {subject.code} · {subject.name}
                      </div>
                    )}
                    <p className="text-[12px] text-[var(--vision-text-muted)]">{ev.description}</p>
                    {ev.location && (
                      <div className="inline-flex items-center gap-1 text-[11px] text-[var(--vision-text-secondary)]">
                        <Icon name="location_on" size={14} />
                        {ev.location}
                      </div>
                    )}
                  </GlassRow>
                )
              })}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  )
}
