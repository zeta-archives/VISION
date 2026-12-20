import { supabase } from '../lib/supabase'
import type {
  ServiceResult,
  SyllabusTopic,
  SyllabusTopicInput,
  SyllabusUnit,
  SyllabusUnitInput,
  TopicStatus,
} from '../types/academic'

const UNIT_COLUMNS = 'id, user_id, subject_id, title, sort_order, created_at'
const TOPIC_COLUMNS =
  'id, user_id, unit_id, subject_id, title, status, notes, reference_url, sort_order, created_at'

function formatDbError(code: string | undefined, message: string): string {
  return code ? `[${code}] ${message}` : message
}

/**
 * Validates an optional URL string using the URL parser, permitting only http: or https:.
 * Returns null for blank input, the trimmed URL if valid, or throws nothing via { url, error }.
 */
export function validateHttpUrl(raw: string | null | undefined): {
  url: string | null
  error: string | null
} {
  if (!raw || !raw.trim()) return { url: null, error: null }
  const trimmed = raw.trim()
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { url: null, error: 'Reference URL must start with http:// or https://.' }
    }
    return { url: parsed.toString(), error: null }
  } catch {
    return { url: null, error: 'Enter a valid URL starting with http:// or https://.' }
  }
}

/** Runtime guard for safely rendering clickable external links. */
export function getSafeExternalHref(raw: string | null | undefined): string | null {
  const { url, error } = validateHttpUrl(raw)
  return error ? null : url
}

function mapUnit(row: Record<string, unknown>): SyllabusUnit {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    subject_id: String(row.subject_id),
    title: String(row.title),
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at),
  }
}

function mapTopic(row: Record<string, unknown>): SyllabusTopic {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    unit_id: String(row.unit_id),
    subject_id: String(row.subject_id),
    title: String(row.title),
    status: String(row.status) as TopicStatus,
    notes: row.notes ? String(row.notes) : null,
    reference_url: row.reference_url ? String(row.reference_url) : null,
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at),
  }
}

// --- Units ---

export async function listSyllabusUnits(
  userId: string,
  subjectIds: string[],
): Promise<ServiceResult<SyllabusUnit[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (subjectIds.length === 0) return { data: [], error: null }

  const { data, error } = await supabase
    .from('syllabus_units')
    .select(UNIT_COLUMNS)
    .eq('user_id', userId)
    .in('subject_id', subjectIds)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: (data ?? []).map((row) => mapUnit(row as Record<string, unknown>)), error: null }
}

export async function createSyllabusUnit(
  userId: string,
  input: SyllabusUnitInput,
): Promise<ServiceResult<SyllabusUnit>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (!input.subject_id) return { data: null, error: 'Select a subject.' }
  if (!input.title.trim()) return { data: null, error: 'Enter a unit title.' }

  const sortOrder = Number.isFinite(Number(input.sort_order)) ? Number(input.sort_order) : 0

  const { data, error } = await supabase
    .from('syllabus_units')
    .insert({
      user_id: userId,
      subject_id: input.subject_id,
      title: input.title.trim(),
      sort_order: Math.trunc(sortOrder),
    })
    .select(UNIT_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapUnit(data as Record<string, unknown>), error: null }
}

export async function updateSyllabusUnit(
  userId: string,
  unitId: string,
  input: { title: string; sort_order: number },
): Promise<ServiceResult<SyllabusUnit>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (!input.title.trim()) return { data: null, error: 'Enter a unit title.' }

  const sortOrder = Number.isFinite(Number(input.sort_order)) ? Number(input.sort_order) : 0

  const { data, error } = await supabase
    .from('syllabus_units')
    .update({
      title: input.title.trim(),
      sort_order: Math.trunc(sortOrder),
    })
    .eq('id', unitId)
    .eq('user_id', userId)
    .select(UNIT_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapUnit(data as Record<string, unknown>), error: null }
}

export async function deleteSyllabusUnit(
  userId: string,
  unitId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('syllabus_units')
    .delete()
    .eq('id', unitId)
    .eq('user_id', userId)

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: null, error: null }
}

// --- Topics ---

export async function listSyllabusTopics(
  userId: string,
  subjectIds: string[],
): Promise<ServiceResult<SyllabusTopic[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (subjectIds.length === 0) return { data: [], error: null }

  const { data, error } = await supabase
    .from('syllabus_topics')
    .select(TOPIC_COLUMNS)
    .eq('user_id', userId)
    .in('subject_id', subjectIds)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: (data ?? []).map((row) => mapTopic(row as Record<string, unknown>)), error: null }
}

export async function createSyllabusTopic(
  userId: string,
  input: SyllabusTopicInput,
): Promise<ServiceResult<SyllabusTopic>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (!input.unit_id || !input.subject_id) return { data: null, error: 'Select a syllabus unit.' }
  if (!input.title.trim()) return { data: null, error: 'Enter a topic title.' }

  const urlCheck = validateHttpUrl(input.reference_url)
  if (urlCheck.error) return { data: null, error: urlCheck.error }

  const sortOrder = Number.isFinite(Number(input.sort_order)) ? Number(input.sort_order) : 0

  const { data, error } = await supabase
    .from('syllabus_topics')
    .insert({
      user_id: userId,
      unit_id: input.unit_id,
      subject_id: input.subject_id,
      title: input.title.trim(),
      status: input.status,
      notes: input.notes?.trim() || null,
      reference_url: urlCheck.url,
      sort_order: Math.trunc(sortOrder),
    })
    .select(TOPIC_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapTopic(data as Record<string, unknown>), error: null }
}

export async function updateSyllabusTopic(
  userId: string,
  topicId: string,
  input: SyllabusTopicInput,
): Promise<ServiceResult<SyllabusTopic>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (!input.unit_id || !input.subject_id) return { data: null, error: 'Select a syllabus unit.' }
  if (!input.title.trim()) return { data: null, error: 'Enter a topic title.' }

  const urlCheck = validateHttpUrl(input.reference_url)
  if (urlCheck.error) return { data: null, error: urlCheck.error }

  const sortOrder = Number.isFinite(Number(input.sort_order)) ? Number(input.sort_order) : 0

  const { data, error } = await supabase
    .from('syllabus_topics')
    .update({
      unit_id: input.unit_id,
      subject_id: input.subject_id,
      title: input.title.trim(),
      status: input.status,
      notes: input.notes?.trim() || null,
      reference_url: urlCheck.url,
      sort_order: Math.trunc(sortOrder),
    })
    .eq('id', topicId)
    .eq('user_id', userId)
    .select(TOPIC_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapTopic(data as Record<string, unknown>), error: null }
}

export async function updateSyllabusTopicStatus(
  userId: string,
  topicId: string,
  status: TopicStatus,
): Promise<ServiceResult<SyllabusTopic>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('syllabus_topics')
    .update({ status })
    .eq('id', topicId)
    .eq('user_id', userId)
    .select(TOPIC_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapTopic(data as Record<string, unknown>), error: null }
}

export async function deleteSyllabusTopic(
  userId: string,
  topicId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('syllabus_topics')
    .delete()
    .eq('id', topicId)
    .eq('user_id', userId)

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: null, error: null }
}
