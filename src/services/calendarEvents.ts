import { supabase } from '../lib/supabase'
import { normalizeTimeToHHMM } from './timetable'
import type { CalendarEvent, CalendarEventInput, ServiceResult } from '../types/academic'

const EVENT_COLUMNS =
  'id, user_id, semester_id, title, event_date, start_time, end_time, description, category, color, is_completed, created_at'

function formatDbError(code: string | undefined, message: string): string {
  return code ? `[${code}] ${message}` : message
}

function normalizeOptionalTime(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null
  return normalizeTimeToHHMM(raw)
}

function mapCalendarEvent(row: Record<string, unknown>): CalendarEvent {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    semester_id: String(row.semester_id),
    title: String(row.title),
    event_date: String(row.event_date),
    start_time: normalizeOptionalTime(row.start_time ? String(row.start_time) : null),
    end_time: normalizeOptionalTime(row.end_time ? String(row.end_time) : null),
    description: row.description ? String(row.description) : null,
    category: row.category ? String(row.category) : 'event',
    color: row.color ? String(row.color) : null,
    is_completed: Boolean(row.is_completed),
    created_at: String(row.created_at),
  }
}

function validateEventInput(input: CalendarEventInput): {
  startTime: string | null
  endTime: string | null
  error: string | null
} {
  if (!input.title.trim()) {
    return { startTime: null, endTime: null, error: 'Enter an event title.' }
  }
  if (!input.event_date.trim()) {
    return { startTime: null, endTime: null, error: 'Select an event date.' }
  }
  const startTime = normalizeOptionalTime(input.start_time)
  const endTime = normalizeOptionalTime(input.end_time)
  const hhmm = /^([01]\d|2[0-3]):[0-5]\d$/
  if ((startTime && !hhmm.test(startTime)) || (endTime && !hhmm.test(endTime))) {
    return { startTime, endTime, error: 'Enter valid 24-hour times (HH:MM).' }
  }
  if (startTime && endTime && endTime <= startTime) {
    return { startTime, endTime, error: 'End time must be after start time.' }
  }
  return { startTime, endTime, error: null }
}

export async function listCalendarEvents(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<CalendarEvent[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('calendar_events')
    .select(EVENT_COLUMNS)
    .eq('user_id', userId)
    .eq('semester_id', semesterId)
    .order('event_date', { ascending: true })
    .order('start_time', { ascending: true, nullsFirst: false })

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return {
    data: (data ?? []).map((row) => mapCalendarEvent(row as Record<string, unknown>)),
    error: null,
  }
}

export async function createCalendarEvent(
  userId: string,
  input: CalendarEventInput,
): Promise<ServiceResult<CalendarEvent>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const check = validateEventInput(input)
  if (check.error) return { data: null, error: check.error }

  const { data, error } = await supabase
    .from('calendar_events')
    .insert({
      user_id: userId,
      semester_id: input.semester_id,
      title: input.title.trim(),
      event_date: input.event_date.trim(),
      start_time: check.startTime,
      end_time: check.endTime,
      description: input.description?.trim() || null,
      category: input.category.trim() || 'event',
      color: input.color?.trim() || null,
      is_completed: Boolean(input.is_completed),
    })
    .select(EVENT_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapCalendarEvent(data as Record<string, unknown>), error: null }
}

export async function updateCalendarEvent(
  userId: string,
  eventId: string,
  input: CalendarEventInput,
): Promise<ServiceResult<CalendarEvent>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const check = validateEventInput(input)
  if (check.error) return { data: null, error: check.error }

  const { data, error } = await supabase
    .from('calendar_events')
    .update({
      semester_id: input.semester_id,
      title: input.title.trim(),
      event_date: input.event_date.trim(),
      start_time: check.startTime,
      end_time: check.endTime,
      description: input.description?.trim() || null,
      category: input.category.trim() || 'event',
      color: input.color?.trim() || null,
      is_completed: Boolean(input.is_completed),
    })
    .eq('id', eventId)
    .eq('user_id', userId)
    .select(EVENT_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapCalendarEvent(data as Record<string, unknown>), error: null }
}

export async function toggleCalendarEventCompleted(
  userId: string,
  eventId: string,
  isCompleted: boolean,
): Promise<ServiceResult<CalendarEvent>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('calendar_events')
    .update({ is_completed: isCompleted })
    .eq('id', eventId)
    .eq('user_id', userId)
    .select(EVENT_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapCalendarEvent(data as Record<string, unknown>), error: null }
}

export async function deleteCalendarEvent(
  userId: string,
  eventId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('calendar_events')
    .delete()
    .eq('id', eventId)
    .eq('user_id', userId)

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: null, error: null }
}
