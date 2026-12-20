import { useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import {
  Badge,
  Button,
  GlassCard,
  GlassRow,
  Icon,
  ProgressBar,
  type BadgeTone,
} from '../components/ui'
import {
  getSubjectById,
  MOCK_ASSESSMENTS,
  MOCK_REVISIONS,
  MOCK_SUBJECTS,
  MOCK_SYLLABUS_UNITS,
} from '../data/mockData'
import type { TopicStatus } from '../types/vision'

const TOPIC_META: Record<TopicStatus, { label: string; tone: BadgeTone; icon: string }> = {
  not_started: { label: 'Not started', tone: 'neutral', icon: 'radio_button_unchecked' },
  in_progress: { label: 'In progress', tone: 'tertiary', icon: 'timelapse' },
  completed: { label: 'Completed', tone: 'primary', icon: 'check_circle' },
  needs_revision: { label: 'Needs revision', tone: 'secondary', icon: 'replay' },
}

export function AcademicsPage() {
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({
    'u-cs201-1': true,
    'u-cs201-2': true,
  })

  const toggleUnit = (unitId: string) => {
    setExpandedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }))
  }

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Academics"
        subtitle="Syllabus progress, topic statuses, scheduled revisions, and assessment marks"
        actions={
          <Button variant="secondary" icon="add" disabled>
            Add Subject (Phase 3)
          </Button>
        }
      />

      {/* Subject cards with credits & syllabus completion */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MOCK_SUBJECTS.map((subject) => (
          <GlassCard key={subject.id} compact className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: subject.color }}
                    aria-hidden="true"
                  />
                  <span className="vision-tabular text-[12px] font-semibold text-[var(--vision-text-muted)]">
                    {subject.code}
                  </span>
                </div>
                <h2 className="mt-1 truncate text-[16px] font-bold text-[var(--vision-text)]">
                  {subject.name}
                </h2>
              </div>
              <Badge tone="neutral" mono>
                {subject.credits} cr
              </Badge>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-[var(--vision-text-secondary)]">Syllabus completion</span>
                <span className="vision-tabular font-semibold text-[var(--vision-text)]">
                  {subject.syllabusPct}%
                </span>
              </div>
              <ProgressBar
                value={subject.syllabusPct}
                tone={subject.syllabusPct >= 65 ? 'primary' : 'tertiary'}
                label={`${subject.name} syllabus ${subject.syllabusPct}%`}
              />
            </div>
            <div className="text-[12px] text-[var(--vision-text-muted)]">
              {subject.faculty} · {subject.room}
            </div>
          </GlassCard>
        ))}
      </div>

      {/* Expandable syllabus units & upcoming revisions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <GlassCard className="lg:col-span-8">
          <h2 className="mb-4 text-[18px] font-bold text-[var(--vision-text)]">
            Syllabus Units &amp; Topics
          </h2>
          <div className="flex flex-col gap-3">
            {MOCK_SYLLABUS_UNITS.map((unit) => {
              const subject = getSubjectById(unit.subjectId)
              const isOpen = Boolean(expandedUnits[unit.id])
              const doneCount = unit.topics.filter((t) => t.status === 'completed').length

              return (
                <div
                  key={unit.id}
                  className="overflow-hidden rounded-[14px] border border-[var(--vision-glass-border-subtle)] bg-[var(--vision-glass-row)]"
                >
                  <button
                    type="button"
                    onClick={() => toggleUnit(unit.id)}
                    aria-expanded={isOpen}
                    className="vision-focus-ring flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--vision-glass-row-hover)]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="vision-tabular text-[11px] font-semibold text-[var(--vision-text-muted)]">
                          {subject?.code}
                        </span>
                        <span className="truncate text-[14px] font-semibold text-[var(--vision-text)]">
                          {unit.title}
                        </span>
                      </div>
                      <div className="vision-tabular mt-0.5 text-[11px] text-[var(--vision-text-muted)]">
                        {doneCount}/{unit.topics.length} completed
                      </div>
                    </div>
                    <Icon
                      name={isOpen ? 'expand_less' : 'expand_more'}
                      size={20}
                      className="text-[var(--vision-text-secondary)]"
                    />
                  </button>

                  {isOpen && (
                    <div className="flex flex-col gap-1.5 border-t border-[var(--vision-glass-border-subtle)] p-3">
                      {unit.topics.map((topic) => {
                        const meta = TOPIC_META[topic.status]
                        return (
                          <div
                            key={topic.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[var(--vision-surface-lowest)]/35 px-3 py-2"
                          >
                            <span className="text-[13px] text-[var(--vision-text)]">{topic.title}</span>
                            <Badge tone={meta.tone} icon={meta.icon}>
                              {meta.label}
                            </Badge>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-4">
          <h2 className="mb-4 text-[18px] font-bold text-[var(--vision-text)]">
            Upcoming Revisions
          </h2>
          <div className="flex flex-col gap-2.5">
            {MOCK_REVISIONS.map((rev) => {
              const subject = getSubjectById(rev.subjectId)
              return (
                <GlassRow key={rev.id} interactive className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="vision-tabular text-[11px] font-semibold text-[var(--vision-tertiary)]">
                      {subject?.code}
                    </span>
                    <span className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                      {rev.displayDate} · {rev.scheduledTime}
                    </span>
                  </div>
                  <div className="text-[13px] font-semibold text-[var(--vision-text)]">
                    {rev.topicTitle}
                  </div>
                </GlassRow>
              )
            })}
          </div>
        </GlassCard>
      </div>

      {/* Marks & assessments preview table */}
      <GlassCard>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
              Marks &amp; Assessments
            </h2>
            <p className="text-[12px] text-[var(--vision-text-muted)]">
              Preview table — custom grading schemes are only applied when configured.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--vision-glass-border-subtle)] text-[11px] font-semibold tracking-[0.04em] text-[var(--vision-text-muted)] uppercase">
                <th className="py-2.5 pr-4">Subject</th>
                <th className="py-2.5 pr-4">Assessment</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4 text-right">Weight</th>
                <th className="py-2.5 text-right">Marks</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_ASSESSMENTS.map((row) => {
                const subject = getSubjectById(row.subjectId)
                return (
                  <tr
                    key={row.id}
                    className="border-b border-[var(--vision-glass-border-subtle)]/60 last:border-b-0"
                  >
                    <td className="vision-tabular py-3 pr-4 font-semibold text-[var(--vision-text-secondary)]">
                      {subject?.code}
                    </td>
                    <td className="py-3 pr-4 font-medium text-[var(--vision-text)]">{row.title}</td>
                    <td className="py-3 pr-4">
                      <Badge tone="neutral">{row.category.replace('_', ' ')}</Badge>
                    </td>
                    <td className="vision-tabular py-3 pr-4 text-[var(--vision-text-muted)]">
                      {row.assessmentDate}
                    </td>
                    <td className="vision-tabular py-3 pr-4 text-right text-[var(--vision-text-muted)]">
                      {row.weightage !== null ? `${row.weightage}%` : '—'}
                    </td>
                    <td className="vision-tabular py-3 text-right font-semibold text-[var(--vision-primary)]">
                      {row.obtainedMarks}/{row.maxMarks}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  )
}
