import { supabase } from '../lib/supabase'
import { normalizeTimeToHHMM } from './timetable'
import type { Revision, RevisionInput, ServiceResult } from '../types/academic'

const REVISION_COLUMNS =
  'id, user_id, semester_id, subject_id, topic_id, scheduled_date, scheduled_time, is_completed, created_at'

function formatDbError(code: string | undefined, message: string): string {
  return code ? `[${code}] ${message}` : message
}

function normalizeOptionalTime(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null
  return normalizeTimeToHHMM(raw)
}

function mapRevision(row: Record<string, unknown>): Revision {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    semester_id: String(row.semester_id),
    subject_id: String(row.subject_id),
    topic_id: String(row.topic_id),
    scheduled_date: String(row.scheduled_date),
    scheduled_time: normalizeOptionalTime(row.scheduled_time ? String(row.scheduled_time) : null),
    is_completed: Boolean(row.is_completed),
    created_at: String(row.created_at),
  }
}

export function sortRevisions(list: Revision[]): Revision[] {
  return [...list].sort((a, b) => {
    if (a.is_completed !== b.is_completed) return a.is_completed ? 1 : -1
    const byDate = a.scheduled_date.localeCompare(b.scheduled_date)
    if (byDate !== 0) return byDate
    return (a.scheduled_time ?? '99:99').localeCompare(b.scheduled_time ?? '99:99')
  })
}

export async function listRevisions(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<Revision[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('revisions')
    .select(REVISION_COLUMNS)
    .eq('user_id', userId)
    .eq('semester_id', semesterId)
    .order('is_completed', { ascending: true })
    .order('scheduled_date', { ascending: true })
    .order('scheduled_time', { ascending: true, nullsFirst: false })

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return {
    data: sortRevisions((data ?? []).map((row) => mapRevision(row as Record<string, unknown>))),
    error: null,
  }
}

export async function createRevision(
  userId: string,
  input: RevisionInput,
): Promise<ServiceResult<Revision>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (!input.topic_id || !input.subject_id) return { data: null, error: 'Select a syllabus topic.' }
  if (!input.scheduled_date) return { data: null, error: 'Select a scheduled date.' }

  const { data, error } = await supabase
    .from('revisions')
    .insert({
      user_id: userId,
      semester_id: input.semester_id,
      subject_id: input.subject_id,
      topic_id: input.topic_id,
      scheduled_date: input.scheduled_date,
      scheduled_time: normalizeOptionalTime(input.scheduled_time),
      is_completed: Boolean(input.is_completed),
    })
    .select(REVISION_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapRevision(data as Record<string, unknown>), error: null }
}

export async function updateRevision(
  userId: string,
  revisionId: string,
  input: RevisionInput,
): Promise<ServiceResult<Revision>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (!input.topic_id || !input.subject_id) return { data: null, error: 'Select a syllabus topic.' }
  if (!input.scheduled_date) return { data: null, error: 'Select a scheduled date.' }

  const { data, error } = await supabase
    .from('revisions')
    .update({
      semester_id: input.semester_id,
      subject_id: input.subject_id,
      topic_id: input.topic_id,
      scheduled_date: input.scheduled_date,
      scheduled_time: normalizeOptionalTime(input.scheduled_time),
      is_completed: Boolean(input.is_completed),
    })
    .eq('id', revisionId)
    .eq('user_id', userId)
    .select(REVISION_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapRevision(data as Record<string, unknown>), error: null }
}

export async function toggleRevisionCompleted(
  userId: string,
  revisionId: string,
  isCompleted: boolean,
): Promise<ServiceResult<Revision>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('revisions')
    .update({ is_completed: isCompleted })
    .eq('id', revisionId)
    .eq('user_id', userId)
    .select(REVISION_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapRevision(data as Record<string, unknown>), error: null }
}

export async function deleteRevision(
  userId: string,
  revisionId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('revisions')
    .delete()
    .eq('id', revisionId)
    .eq('user_id', userId)

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: null, error: null }
}
