import { supabase } from '../lib/supabase'
import type { DayOfWeek, ServiceResult, TimetableEntry, TimetableEntryInput } from '../types/academic'

const TIMETABLE_COLUMNS =
  'id, user_id, semester_id, subject_id, day_of_week, start_time, end_time, room, created_at'

/** Normalizes PostgreSQL TIME strings ('09:00:00' or '9:00') to zero-padded 'HH:MM'. */
export function normalizeTimeToHHMM(raw: string): string {
  const trimmed = raw.trim()
  const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed)
  if (!match) return trimmed.slice(0, 5)
  const hh = match[1].padStart(2, '0')
  const mm = match[2]
  return `${hh}:${mm}`
}

function mapTimetableEntry(row: Record<string, unknown>): TimetableEntry {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    semester_id: String(row.semester_id),
    subject_id: String(row.subject_id),
    day_of_week: Number(row.day_of_week) as DayOfWeek,
    start_time: normalizeTimeToHHMM(String(row.start_time)),
    end_time: normalizeTimeToHHMM(String(row.end_time)),
    room: row.room ? String(row.room) : null,
    created_at: String(row.created_at),
  }
}

function validateTimetableTimes(startRaw: string, endRaw: string): {
  start: string
  end: string
  error: string | null
} {
  const start = normalizeTimeToHHMM(startRaw)
  const end = normalizeTimeToHHMM(endRaw)
  const hhmm = /^([01]\d|2[0-3]):[0-5]\d$/
  if (!hhmm.test(start) || !hhmm.test(end)) {
    return { start, end, error: 'Enter valid start and end times (HH:MM).' }
  }
  if (end <= start) {
    return { start, end, error: 'End time must be after start time.' }
  }
  return { start, end, error: null }
}

export async function listTimetableEntries(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<TimetableEntry[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('timetable_entries')
    .select(TIMETABLE_COLUMNS)
    .eq('user_id', userId)
    .eq('semester_id', semesterId)
    .order('day_of_week', { ascending: true })
    .order('start_time', { ascending: true })

  if (error) return { data: null, error: error.code ? `[${error.code}] ${error.message}` : error.message }
  return {
    data: (data ?? []).map((row) => mapTimetableEntry(row as Record<string, unknown>)),
    error: null,
  }
}

export async function createTimetableEntry(
  userId: string,
  input: TimetableEntryInput,
): Promise<ServiceResult<TimetableEntry>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  if (!input.subject_id) return { data: null, error: 'Select a subject.' }
  const { start, end, error: timeError } = validateTimetableTimes(input.start_time, input.end_time)
  if (timeError) return { data: null, error: timeError }

  // Multiple slots of the same subject on the same day are explicitly allowed.
  const { data, error } = await supabase
    .from('timetable_entries')
    .insert({
      user_id: userId,
      semester_id: input.semester_id,
      subject_id: input.subject_id,
      day_of_week: input.day_of_week,
      start_time: start,
      end_time: end,
      room: input.room?.trim() || null,
    })
    .select(TIMETABLE_COLUMNS)
    .single()

  if (error) return { data: null, error: error.code ? `[${error.code}] ${error.message}` : error.message }
  return { data: mapTimetableEntry(data as Record<string, unknown>), error: null }
}

export async function updateTimetableEntry(
  userId: string,
  entryId: string,
  input: Omit<TimetableEntryInput, 'semester_id'>,
): Promise<ServiceResult<TimetableEntry>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  if (!input.subject_id) return { data: null, error: 'Select a subject.' }
  const { start, end, error: timeError } = validateTimetableTimes(input.start_time, input.end_time)
  if (timeError) return { data: null, error: timeError }

  const { data, error } = await supabase
    .from('timetable_entries')
    .update({
      subject_id: input.subject_id,
      day_of_week: input.day_of_week,
      start_time: start,
      end_time: end,
      room: input.room?.trim() || null,
    })
    .eq('id', entryId)
    .eq('user_id', userId)
    .select(TIMETABLE_COLUMNS)
    .single()

  if (error) return { data: null, error: error.code ? `[${error.code}] ${error.message}` : error.message }
  return { data: mapTimetableEntry(data as Record<string, unknown>), error: null }
}

export async function deleteTimetableEntry(
  userId: string,
  entryId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('timetable_entries')
    .delete()
    .eq('id', entryId)
    .eq('user_id', userId)

  if (error) return { data: null, error: error.message }
  return { data: null, error: null }
}
