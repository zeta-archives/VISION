import { useState, type FormEvent } from 'react'
import { formatLocalDateDisplay } from '../../utils/lectureGenerator'
import type {
  Assessment,
  AssessmentCategory,
  AssessmentInput,
  ServiceResult,
  Subject,
} from '../../types/academic'
import { Badge, Button, GlassCard, GlassRow, Input, Modal, Select } from '../ui'

const CATEGORY_LABELS: Record<AssessmentCategory, string> = {
  quiz: 'Quiz',
  assignment: 'Assignment',
  mid_sem: 'Mid-Sem',
  practical: 'Practical / Lab',
  end_sem: 'End-Sem',
  custom: 'Custom',
}

const CATEGORIES: AssessmentCategory[] = [
  'quiz',
  'assignment',
  'mid_sem',
  'practical',
  'end_sem',
  'custom',
]

type AssessmentsSectionProps = {
  subjects: Subject[]
  selectedSubjectId: string
  assessments: Assessment[]
  loading: boolean
  error: string | null
  onCreateAssessment: (
    input: Omit<AssessmentInput, 'semester_id'>,
  ) => Promise<ServiceResult<Assessment>>
  onUpdateAssessment: (
    assessmentId: string,
    input: Omit<AssessmentInput, 'semester_id'>,
  ) => Promise<ServiceResult<Assessment>>
  onDeleteAssessment: (assessmentId: string) => Promise<ServiceResult<null>>
}

export function AssessmentsSection({
  subjects,
  selectedSubjectId,
  assessments,
  loading,
  error,
  onCreateAssessment,
  onUpdateAssessment,
  onDeleteAssessment,
}: AssessmentsSectionProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Assessment | null>(null)
  const [subjectId, setSubjectId] = useState('')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState<AssessmentCategory>('quiz')
  const [maxMarks, setMaxMarks] = useState('20')
  const [obtainedMarks, setObtainedMarks] = useState('')
  const [weightage, setWeightage] = useState('')
  const [assessmentDate, setAssessmentDate] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<Assessment | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const subjectsById = new Map(subjects.map((s) => [s.id, s]))

  const visibleAssessments =
    selectedSubjectId === 'all'
      ? assessments
      : assessments.filter((a) => a.subject_id === selectedSubjectId)

  const totalObtained = visibleAssessments.reduce((sum, a) => sum + Number(a.obtained_marks), 0)
  const totalMax = visibleAssessments.reduce((sum, a) => sum + Number(a.max_marks), 0)
  const aggregatePct = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : null

  const openCreate = () => {
    setEditing(null)
    setSubjectId(selectedSubjectId !== 'all' ? selectedSubjectId : subjects[0]?.id ?? '')
    setTitle('')
    setCategory('quiz')
    setMaxMarks('20')
    setObtainedMarks('')
    setWeightage('')
    setAssessmentDate('')
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (row: Assessment) => {
    setEditing(row)
    setSubjectId(row.subject_id)
    setTitle(row.title)
    setCategory(row.category)
    setMaxMarks(String(Number(row.max_marks)))
    setObtainedMarks(String(Number(row.obtained_marks)))
    setWeightage(row.weightage === null ? '' : String(Number(row.weightage)))
    setAssessmentDate(row.assessment_date ?? '')
    setFormError(null)
    setModalOpen(true)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(null)

    if (!subjectId) {
      setFormError('Select a subject.')
      return
    }
    if (!title.trim()) {
      setFormError('Enter an assessment title.')
      return
    }
    if (maxMarks.trim() === '') {
      setFormError('Enter maximum marks.')
      return
    }
    if (obtainedMarks.trim() === '') {
      setFormError('Enter obtained marks (0 is allowed).')
      return
    }

    const maxNum = Number(maxMarks)
    const obtainedNum = Number(obtainedMarks)

    if (!Number.isFinite(maxNum) || maxNum <= 0) {
      setFormError('Maximum marks must be greater than 0.')
      return
    }
    if (!Number.isFinite(obtainedNum) || obtainedNum < 0) {
      setFormError('Obtained marks must be 0 or higher.')
      return
    }
    if (obtainedNum > maxNum) {
      setFormError('Obtained marks cannot exceed maximum marks.')
      return
    }

    // Blank weightage MUST stay null (never Number('') -> 0).
    let parsedWeightage: number | null = null
    if (weightage.trim() !== '') {
      const w = Number(weightage)
      if (!Number.isFinite(w) || w < 0 || w > 100) {
        setFormError('Weightage must be between 0 and 100.')
        return
      }
      parsedWeightage = w
    }

    setSaving(true)
    const payload: Omit<AssessmentInput, 'semester_id'> = {
      subject_id: subjectId,
      title: title.trim(),
      category,
      max_marks: maxNum,
      obtained_marks: obtainedNum,
      weightage: parsedWeightage,
      assessment_date: assessmentDate.trim() || null,
    }
    const result = editing
      ? await onUpdateAssessment(editing.id, payload)
      : await onCreateAssessment(payload)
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
    const result = await onDeleteAssessment(deleteTarget.id)
    setDeleting(false)
    if (result.error) {
      setDeleteError(result.error)
      return
    }
    setDeleteTarget(null)
  }

  return (
    <GlassCard>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
              Marks &amp; Assessments
            </h2>
            {aggregatePct !== null && (
              <Badge tone="primary" mono>
                {totalObtained}/{totalMax} ({aggregatePct}%)
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
            Raw marks totals are shown here. No grading formula is assumed when weightage is left blank.
          </p>
        </div>
        <Button variant="primary" size="sm" icon="add" onClick={openCreate}>
          Add Marks
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="vision-glass-row mb-3 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
        >
          Could not load assessments: {error}
        </div>
      )}

      {loading ? (
        <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
          Loading assessments...
        </GlassRow>
      ) : visibleAssessments.length === 0 ? (
        <GlassRow className="flex flex-col items-start gap-2.5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[13px] text-[var(--vision-text-muted)]">
            No assessment marks recorded for this selection yet.
          </span>
          <Button variant="secondary" size="sm" icon="add" onClick={openCreate}>
            Record first assessment
          </Button>
        </GlassRow>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--vision-glass-border-subtle)] text-[11px] font-semibold tracking-[0.04em] text-[var(--vision-text-muted)] uppercase">
                <th className="py-2.5 pr-4">Subject</th>
                <th className="py-2.5 pr-4">Assessment</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Date</th>
                <th className="py-2.5 pr-4 text-right">Weight</th>
                <th className="py-2.5 pr-4 text-right">Marks</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleAssessments.map((row) => {
                const subject = subjectsById.get(row.subject_id)
                const pct =
                  Number(row.max_marks) > 0
                    ? Number(((Number(row.obtained_marks) / Number(row.max_marks)) * 100).toFixed(1))
                    : 0
                return (
                  <tr
                    key={row.id}
                    className="border-b border-[var(--vision-glass-border-subtle)]/60 last:border-b-0"
                  >
                    <td className="vision-tabular py-3 pr-4 font-semibold text-[var(--vision-text-secondary)]">
                      {subject?.code ?? 'SUBJ'}
                    </td>
                    <td className="py-3 pr-4 font-medium text-[var(--vision-text)]">{row.title}</td>
                    <td className="py-3 pr-4">
                      <Badge tone="neutral">{CATEGORY_LABELS[row.category]}</Badge>
                    </td>
                    <td className="vision-tabular py-3 pr-4 text-[var(--vision-text-muted)]">
                      {row.assessment_date ? formatLocalDateDisplay(row.assessment_date) : '—'}
                    </td>
                    <td className="vision-tabular py-3 pr-4 text-right text-[var(--vision-text-muted)]">
                      {row.weightage !== null ? `${Number(row.weightage)}%` : '—'}
                    </td>
                    <td className="vision-tabular py-3 pr-4 text-right font-semibold text-[var(--vision-primary)]">
                      {Number(row.obtained_marks)}/{Number(row.max_marks)}{' '}
                      <span className="text-[11px] font-normal text-[var(--vision-text-muted)]">
                        ({pct}%)
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-0.5">
                        <Button
                          variant="quiet"
                          size="sm"
                          icon="edit"
                          onClick={() => openEdit(row)}
                          aria-label={`Edit ${row.title}`}
                          className="px-2"
                        />
                        <Button
                          variant="quiet"
                          size="sm"
                          icon="delete"
                          onClick={() => {
                            setDeleteError(null)
                            setDeleteTarget(row)
                          }}
                          aria-label={`Delete ${row.title}`}
                          className="px-2 text-[var(--vision-error)] hover:bg-[var(--vision-error-soft)] hover:text-[var(--vision-error)]"
                        />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Assessment Modal */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editing ? 'Edit Assessment' : 'Add Assessment Marks'}
        footer={
          <>
            <Button variant="quiet" disabled={saving} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="assessment-form"
              variant="primary"
              icon="check"
              disabled={saving}
            >
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Save marks'}
            </Button>
          </>
        }
      >
        <form id="assessment-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              disabled={saving}
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} — {sub.name}
                </option>
              ))}
            </Select>
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as AssessmentCategory)}
              disabled={saving}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </Select>
          </div>
          <Input
            label="Title"
            placeholder="e.g., Quiz 1 — Asymptotics & Lists"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={saving}
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Obtained marks"
              type="number"
              step="0.01"
              min={0}
              placeholder="e.g., 18 (or 0)"
              value={obtainedMarks}
              onChange={(e) => setObtainedMarks(e.target.value)}
              disabled={saving}
              required
            />
            <Input
              label="Maximum marks"
              type="number"
              step="0.01"
              min={0.01}
              value={maxMarks}
              onChange={(e) => setMaxMarks(e.target.value)}
              disabled={saving}
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Weightage % (optional)"
              type="number"
              step="0.01"
              min={0}
              max={100}
              placeholder="Leave blank if unset"
              value={weightage}
              onChange={(e) => setWeightage(e.target.value)}
              disabled={saving}
            />
            <Input
              label="Assessment date (optional)"
              type="date"
              value={assessmentDate}
              onChange={(e) => setAssessmentDate(e.target.value)}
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
      </Modal>

      {/* Delete Assessment Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete Assessment?"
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
    </GlassCard>
  )
}
