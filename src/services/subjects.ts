import { supabase } from '../lib/supabase'
import type { ServiceResult, Subject, SubjectInput } from '../types/academic'

const SUBJECT_COLUMNS =
  'id, user_id, semester_id, name, code, credits, min_attendance_pct, color, faculty, room, created_at'

function mapSubject(row: Record<string, unknown>): Subject {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    semester_id: String(row.semester_id),
    name: String(row.name),
    code: String(row.code),
    credits: Number(row.credits),
    min_attendance_pct: Number(row.min_attendance_pct),
    color: String(row.color ?? '#6EE755'),
    faculty: row.faculty ? String(row.faculty) : null,
    room: row.room ? String(row.room) : null,
    created_at: String(row.created_at),
  }
}

function validateSubjectInput(input: SubjectInput): string | null {
  if (!input.name.trim()) return 'Enter a subject name.'
  if (!input.code.trim()) return 'Enter a subject code.'
  const credits = Number(input.credits)
  if (!Number.isFinite(credits) || credits < 0) return 'Credits must be 0 or higher.'
  const minPct = Number(input.min_attendance_pct)
  if (!Number.isFinite(minPct) || minPct < 0 || minPct > 100) {
    return 'Minimum attendance must be between 0% and 100%.'
  }
  return null
}

export async function listSubjects(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<Subject[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('subjects')
    .select(SUBJECT_COLUMNS)
    .eq('user_id', userId)
    .eq('semester_id', semesterId)
    .order('code', { ascending: true })

  if (error) return { data: null, error: error.code ? `[${error.code}] ${error.message}` : error.message }
  return { data: (data ?? []).map((row) => mapSubject(row as Record<string, unknown>)), error: null }
}

export async function createSubject(
  userId: string,
  input: SubjectInput,
): Promise<ServiceResult<Subject>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const validationError = validateSubjectInput(input)
  if (validationError) return { data: null, error: validationError }

  const { data, error } = await supabase
    .from('subjects')
    .insert({
      user_id: userId,
      semester_id: input.semester_id,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      credits: Number(input.credits),
      min_attendance_pct: Number(input.min_attendance_pct),
      color: input.color || '#6EE755',
      faculty: input.faculty?.trim() || null,
      room: input.room?.trim() || null,
    })
    .select(SUBJECT_COLUMNS)
    .single()

  if (error) return { data: null, error: error.code ? `[${error.code}] ${error.message}` : error.message }
  return { data: mapSubject(data as Record<string, unknown>), error: null }
}

export async function updateSubject(
  userId: string,
  subjectId: string,
  input: Omit<SubjectInput, 'semester_id'>,
): Promise<ServiceResult<Subject>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const validationError = validateSubjectInput({ ...input, semester_id: '' })
  if (validationError) return { data: null, error: validationError }

  const { data, error } = await supabase
    .from('subjects')
    .update({
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      credits: Number(input.credits),
      min_attendance_pct: Number(input.min_attendance_pct),
      color: input.color || '#6EE755',
      faculty: input.faculty?.trim() || null,
      room: input.room?.trim() || null,
    })
    .eq('id', subjectId)
    .eq('user_id', userId)
    .select(SUBJECT_COLUMNS)
    .single()

  if (error) return { data: null, error: error.code ? `[${error.code}] ${error.message}` : error.message }
  return { data: mapSubject(data as Record<string, unknown>), error: null }
}

export async function deleteSubject(
  userId: string,
  subjectId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('subjects')
    .delete()
    .eq('id', subjectId)
    .eq('user_id', userId)

  if (error) return { data: null, error: error.message }
  return { data: null, error: null }
}
