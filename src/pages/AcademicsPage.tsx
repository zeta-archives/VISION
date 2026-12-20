import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AssessmentsSection,
  RevisionsSection,
  SyllabusSection,
} from '../components/academics'
import { PageHeader } from '../components/layout/PageHeader'
import { Badge, Button, GlassCard, ProgressBar } from '../components/ui'
import { useAcademic } from '../contexts/AcademicContext'
import { useAcademicsData } from '../hooks/useAcademicsData'
import type { SyllabusTopic } from '../types/academic'

export function AcademicsPage() {
  const { activeSemester, subjects, loadingSemesters } = useAcademic()
  const {
    units,
    topics,
    revisions,
    assessments,
    loadingSyllabus,
    loadingSemesterExtras,
    sectionErrors,
    createUnit,
    updateUnit,
    deleteUnit,
    createTopic,
    updateTopic,
    updateTopicStatus,
    deleteTopic,
    createRevision,
    updateRevision,
    toggleRevisionCompleted,
    deleteRevision,
    createAssessment,
    updateAssessment,
    deleteAssessment,
  } = useAcademicsData()

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all')
  const [presetRevisionTopic, setPresetRevisionTopic] = useState<SyllabusTopic | null>(null)

  const handleClearPresetTopic = useCallback(() => {
    setPresetRevisionTopic(null)
  }, [])

  // Guard against stale selection after deleting a subject or switching semesters.
  const effectiveSubjectId =
    selectedSubjectId === 'all' || subjects.some((s) => s.id === selectedSubjectId)
      ? selectedSubjectId
      : 'all'

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Academics"
        subtitle={
          activeSemester
            ? `${activeSemester.name} · Syllabus progress, topic statuses, revisions, and assessment marks`
            : 'Syllabus progress, topic statuses, scheduled revisions, and assessment marks'
        }
        actions={
          <Link to="/settings">
            <Button variant="secondary" icon="settings">
              Manage Subjects
            </Button>
          </Link>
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
              Create and activate a semester in Settings to organize your syllabus, revisions, and marks.
            </p>
          </div>
          <Link to="/settings">
            <Button variant="primary" icon="settings">
              Open Settings
            </Button>
          </Link>
        </GlassCard>
      ) : subjects.length === 0 ? (
        <GlassCard className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">Add your subjects first</h2>
            <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
              No subjects exist in <strong>{activeSemester.name}</strong> yet. Add subjects in Settings to track syllabi, revisions, and assessment marks.
            </p>
          </div>
          <Link to="/settings">
            <Button variant="primary" icon="settings">
              Go to Settings
            </Button>
          </Link>
        </GlassCard>
      ) : (
        <>
          {/* Live Subject summary cards with computed syllabus completion */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((subject) => {
              const subjectTopics = topics.filter((t) => t.subject_id === subject.id)
              const completedCount = subjectTopics.filter((t) => t.status === 'completed').length
              const syllabusPct =
                subjectTopics.length > 0
                  ? Math.round((completedCount / subjectTopics.length) * 100)
                  : 0
              const isSelected = effectiveSubjectId === subject.id

              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(isSelected ? 'all' : subject.id)}
                  aria-pressed={isSelected}
                  className="vision-focus-ring cursor-pointer rounded-[22px] text-left transition-transform hover:scale-[1.01]"
                >
                  <GlassCard
                    compact
                    className={`flex h-full flex-col gap-3 transition-colors ${
                      isSelected ? 'border-[var(--vision-primary-border)]' : ''
                    }`}
                  >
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
                        {Number(subject.credits)} cr
                      </Badge>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-[var(--vision-text-secondary)]">
                          Syllabus ({completedCount}/{subjectTopics.length})
                        </span>
                        <span className="vision-tabular font-semibold text-[var(--vision-text)]">
                          {syllabusPct}%
                        </span>
                      </div>
                      <ProgressBar
                        value={syllabusPct}
                        tone={syllabusPct >= 65 ? 'primary' : 'tertiary'}
                        label={`${subject.name} syllabus ${syllabusPct}%`}
                      />
                    </div>
                    {(subject.faculty || subject.room) && (
                      <div className="truncate text-[12px] text-[var(--vision-text-muted)]">
                        {[subject.faculty, subject.room].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </GlassCard>
                </button>
              )
            })}
          </div>

          {/* Subject filter pills */}
          <div
            className="vision-no-scrollbar flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="Filter academics by subject"
          >
            <Button
              size="sm"
              variant={effectiveSubjectId === 'all' ? 'primary' : 'secondary'}
              onClick={() => setSelectedSubjectId('all')}
            >
              All subjects
            </Button>
            {subjects.map((subject) => (
              <Button
                key={subject.id}
                size="sm"
                variant={effectiveSubjectId === subject.id ? 'primary' : 'secondary'}
                onClick={() => setSelectedSubjectId(subject.id)}
              >
                {subject.code}
              </Button>
            ))}
          </div>

          {/* Expandable syllabus units & revisions */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <SyllabusSection
              subjects={subjects}
              selectedSubjectId={effectiveSubjectId}
              units={units}
              topics={topics}
              loading={loadingSyllabus}
              unitError={sectionErrors.units}
              topicError={sectionErrors.topics}
              onCreateUnit={createUnit}
              onUpdateUnit={updateUnit}
              onDeleteUnit={deleteUnit}
              onCreateTopic={createTopic}
              onUpdateTopic={updateTopic}
              onUpdateTopicStatus={updateTopicStatus}
              onDeleteTopic={deleteTopic}
              onScheduleRevision={(topic) => setPresetRevisionTopic(topic)}
            />
            <RevisionsSection
              subjects={subjects}
              selectedSubjectId={effectiveSubjectId}
              topics={topics}
              revisions={revisions}
              loading={loadingSemesterExtras}
              error={sectionErrors.revisions}
              presetTopic={presetRevisionTopic}
              onClearPresetTopic={handleClearPresetTopic}
              onCreateRevision={createRevision}
              onUpdateRevision={updateRevision}
              onToggleCompleted={toggleRevisionCompleted}
              onDeleteRevision={deleteRevision}
            />
          </div>

          {/* Marks & assessments */}
          <AssessmentsSection
            subjects={subjects}
            selectedSubjectId={effectiveSubjectId}
            assessments={assessments}
            loading={loadingSemesterExtras}
            error={sectionErrors.assessments}
            onCreateAssessment={createAssessment}
            onUpdateAssessment={updateAssessment}
            onDeleteAssessment={deleteAssessment}
          />
        </>
      )}
    </div>
  )
}
