import { supabase } from '../lib/supabase'
import type { Holiday, HolidayInput, HolidayType, ServiceResult } from '../types/academic'

const HOLIDAY_COLUMNS = 'id, user_id, semester_id, holiday_date, title, type, created_at'

function mapHoliday(row: Record<string, unknown>): Holiday {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    semester_id: String(row.semester_id),
    holiday_date: String(row.holiday_date),
    title: String(row.title),
    type: String(row.type) as HolidayType,
    created_at: String(row.created_at),
  }
}

function normalizeHolidayError(code: string | undefined, message: string): string {
  if (code === '23505' || message.toLowerCase().includes('holidays_unique_semester_date')) {
    return 'A holiday or non-teaching day is already recorded for this date in the active semester.'
  }
  return code ? `[${code}] ${message}` : message
}

export async function listHolidays(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<Holiday[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('holidays')
    .select(HOLIDAY_COLUMNS)
    .eq('user_id', userId)
    .eq('semester_id', semesterId)
    .order('holiday_date', { ascending: true })

  if (error) return { data: null, error: error.code ? `[${error.code}] ${error.message}` : error.message }
  return { data: (data ?? []).map((row) => mapHoliday(row as Record<string, unknown>)), error: null }
}

export async function createHoliday(
  userId: string,
  input: HolidayInput,
): Promise<ServiceResult<Holiday>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  if (!input.holiday_date) return { data: null, error: 'Select a date.' }
  if (!input.title.trim()) return { data: null, error: 'Enter a title or reason.' }

  const { data, error } = await supabase
    .from('holidays')
    .insert({
      user_id: userId,
      semester_id: input.semester_id,
      holiday_date: input.holiday_date,
      title: input.title.trim(),
      type: input.type,
    })
    .select(HOLIDAY_COLUMNS)
    .single()

  if (error) return { data: null, error: normalizeHolidayError(error.code, error.message) }
  return { data: mapHoliday(data as Record<string, unknown>), error: null }
}

export async function updateHoliday(
  userId: string,
  holidayId: string,
  input: Omit<HolidayInput, 'semester_id'>,
): Promise<ServiceResult<Holiday>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  if (!input.holiday_date) return { data: null, error: 'Select a date.' }
  if (!input.title.trim()) return { data: null, error: 'Enter a title or reason.' }

  const { data, error } = await supabase
    .from('holidays')
    .update({
      holiday_date: input.holiday_date,
      title: input.title.trim(),
      type: input.type,
    })
    .eq('id', holidayId)
    .eq('user_id', userId)
    .select(HOLIDAY_COLUMNS)
    .single()

  if (error) return { data: null, error: normalizeHolidayError(error.code, error.message) }
  return { data: mapHoliday(data as Record<string, unknown>), error: null }
}

export async function deleteHoliday(
  userId: string,
  holidayId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('holidays')
    .delete()
    .eq('id', holidayId)
    .eq('user_id', userId)

  if (error) return { data: null, error: error.message }
  return { data: null, error: null }
}
