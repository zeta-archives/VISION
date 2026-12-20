import { supabase } from '../lib/supabase'
import type {
  Assessment,
  AssessmentCategory,
  AssessmentInput,
  ServiceResult,
} from '../types/academic'

const ASSESSMENT_COLUMNS =
  'id, user_id, semester_id, subject_id, title, category, max_marks, obtained_marks, weightage, assessment_date, created_at'

function formatDbError(code: string | undefined, message: string): string {
  return code ? `[${code}] ${message}` : message
}

function mapAssessment(row: Record<string, unknown>): Assessment {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    semester_id: String(row.semester_id),
    subject_id: String(row.subject_id),
    title: String(row.title),
    category: String(row.category) as AssessmentCategory,
    max_marks: Number(row.max_marks),
    obtained_marks: Number(row.obtained_marks),
    weightage: row.weightage === null || row.weightage === undefined ? null : Number(row.weightage),
    assessment_date: row.assessment_date ? String(row.assessment_date) : null,
    created_at: String(row.created_at),
  }
}

function validateAssessmentInput(input: AssessmentInput): string | null {
  if (!input.subject_id) return 'Select a subject.'
  if (!input.title.trim()) return 'Enter an assessment title.'

  const maxMarks = Number(input.max_marks)
  const obtainedMarks = Number(input.obtained_marks)

  if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
    return 'Maximum marks must be greater than 0.'
  }
  if (!Number.isFinite(obtainedMarks) || obtainedMarks < 0) {
    return 'Obtained marks must be 0 or higher.'
  }
  if (obtainedMarks > maxMarks) {
    return 'Obtained marks cannot exceed maximum marks.'
  }

  if (input.weightage !== null) {
    const weight = Number(input.weightage)
    if (!Number.isFinite(weight) || weight < 0 || weight > 100) {
      return 'Weightage must be between 0 and 100.'
    }
  }

  return null
}

export async function listAssessments(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<Assessment[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('assessments')
    .select(ASSESSMENT_COLUMNS)
    .eq('user_id', userId)
    .eq('semester_id', semesterId)
    .order('assessment_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return {
    data: (data ?? []).map((row) => mapAssessment(row as Record<string, unknown>)),
    error: null,
  }
}

export async function createAssessment(
  userId: string,
  input: AssessmentInput,
): Promise<ServiceResult<Assessment>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const validationError = validateAssessmentInput(input)
  if (validationError) return { data: null, error: validationError }

  const { data, error } = await supabase
    .from('assessments')
    .insert({
      user_id: userId,
      semester_id: input.semester_id,
      subject_id: input.subject_id,
      title: input.title.trim(),
      category: input.category,
      max_marks: Number(input.max_marks),
      obtained_marks: Number(input.obtained_marks),
      weightage: input.weightage === null ? null : Number(input.weightage),
      assessment_date: input.assessment_date?.trim() || null,
    })
    .select(ASSESSMENT_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapAssessment(data as Record<string, unknown>), error: null }
}

export async function updateAssessment(
  userId: string,
  assessmentId: string,
  input: AssessmentInput,
): Promise<ServiceResult<Assessment>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const validationError = validateAssessmentInput(input)
  if (validationError) return { data: null, error: validationError }

  const { data, error } = await supabase
    .from('assessments')
    .update({
      semester_id: input.semester_id,
      subject_id: input.subject_id,
      title: input.title.trim(),
      category: input.category,
      max_marks: Number(input.max_marks),
      obtained_marks: Number(input.obtained_marks),
      weightage: input.weightage === null ? null : Number(input.weightage),
      assessment_date: input.assessment_date?.trim() || null,
    })
    .eq('id', assessmentId)
    .eq('user_id', userId)
    .select(ASSESSMENT_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapAssessment(data as Record<string, unknown>), error: null }
}

export async function deleteAssessment(
  userId: string,
  assessmentId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('assessments')
    .delete()
    .eq('id', assessmentId)
    .eq('user_id', userId)

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: null, error: null }
}
