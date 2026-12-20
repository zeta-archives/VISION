import { supabase } from '../lib/supabase'
import type { Semester, SemesterInput, ServiceResult } from '../types/academic'

const SEMESTER_COLUMNS =
  'id, user_id, name, start_date, end_date, mid_sem_start, end_sem_start, is_active, created_at'

function mapSemester(row: Record<string, unknown>): Semester {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    name: String(row.name),
    start_date: String(row.start_date),
    end_date: String(row.end_date),
    mid_sem_start: row.mid_sem_start ? String(row.mid_sem_start) : null,
    end_sem_start: row.end_sem_start ? String(row.end_sem_start) : null,
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at),
  }
}

export async function listSemesters(userId: string): Promise<ServiceResult<Semester[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('semesters')
    .select(SEMESTER_COLUMNS)
    .eq('user_id', userId)
    .order('is_active', { ascending: false })
    .order('start_date', { ascending: false })

  if (error) return { data: null, error: error.code ? `[${error.code}] ${error.message}` : error.message }
  return { data: (data ?? []).map((row) => mapSemester(row as Record<string, unknown>)), error: null }
}

async function deactivateActiveSemesters(userId: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('semesters')
    .update({ is_active: false })
    .eq('user_id', userId)
    .eq('is_active', true)

  return { error: error ? error.message : null }
}

export async function createSemester(
  userId: string,
  input: SemesterInput,
): Promise<ServiceResult<Semester>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const name = input.name.trim()
  if (!name) return { data: null, error: 'Enter a semester name.' }
  if (!input.start_date || !input.end_date) {
    return { data: null, error: 'Start and end dates are required.' }
  }
  if (input.end_date < input.start_date) {
    return { data: null, error: 'End date cannot be earlier than start date.' }
  }

  const shouldActivate = Boolean(input.is_active)
  if (shouldActivate) {
    // Deactivate existing active semester first to satisfy idx_semesters_one_active_per_user.
    const deactivateResult = await deactivateActiveSemesters(userId)
    if (deactivateResult.error) {
      return { data: null, error: deactivateResult.error }
    }
  }

  const { data, error } = await supabase
    .from('semesters')
    .insert({
      user_id: userId,
      name,
      start_date: input.start_date,
      end_date: input.end_date,
      mid_sem_start: input.mid_sem_start || null,
      end_sem_start: input.end_sem_start || null,
      is_active: shouldActivate,
    })
    .select(SEMESTER_COLUMNS)
    .single()

  if (error) return { data: null, error: error.code ? `[${error.code}] ${error.message}` : error.message }
  return { data: mapSemester(data as Record<string, unknown>), error: null }
}

export async function updateSemester(
  userId: string,
  semesterId: string,
  input: Omit<SemesterInput, 'is_active'>,
): Promise<ServiceResult<Semester>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const name = input.name.trim()
  if (!name) return { data: null, error: 'Enter a semester name.' }
  if (!input.start_date || !input.end_date) {
    return { data: null, error: 'Start and end dates are required.' }
  }
  if (input.end_date < input.start_date) {
    return { data: null, error: 'End date cannot be earlier than start date.' }
  }

  const { data, error } = await supabase
    .from('semesters')
    .update({
      name,
      start_date: input.start_date,
      end_date: input.end_date,
      mid_sem_start: input.mid_sem_start || null,
      end_sem_start: input.end_sem_start || null,
    })
    .eq('id', semesterId)
    .eq('user_id', userId)
    .select(SEMESTER_COLUMNS)
    .single()

  if (error) return { data: null, error: error.message }
  return { data: mapSemester(data as Record<string, unknown>), error: null }
}

export async function setActiveSemester(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<Semester>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  // Deactivate any currently active semester first to satisfy partial unique index.
  const deactivateResult = await deactivateActiveSemesters(userId)
  if (deactivateResult.error) {
    return { data: null, error: deactivateResult.error }
  }

  const { data, error } = await supabase
    .from('semesters')
    .update({ is_active: true })
    .eq('id', semesterId)
    .eq('user_id', userId)
    .select(SEMESTER_COLUMNS)
    .single()

  if (error) return { data: null, error: error.message }
  return { data: mapSemester(data as Record<string, unknown>), error: null }
}

export async function deleteSemester(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('semesters')
    .delete()
    .eq('id', semesterId)
    .eq('user_id', userId)

  if (error) return { data: null, error: error.message }
  return { data: null, error: null }
}
