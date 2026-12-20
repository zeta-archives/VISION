import { supabase } from '../lib/supabase'
import * as holidaysService from './holidays'
import { listTimetableEntries, normalizeTimeToHHMM } from './timetable'
import { buildPlannedLectureCandidates } from '../utils/lectureGenerator'
import type {
  ExtraLectureInput,
  GeneratedLecturesResult,
  HolidayType,
  Lecture,
  LectureStatus,
  MarkDayOffResult,
  Semester,
  ServiceResult,
} from '../types/academic'

const LECTURE_COLUMNS =
  'id, user_id, semester_id, subject_id, timetable_entry_id, lecture_date, start_time, end_time, is_extra, status, notes, created_at'

const INSERT_CHUNK_SIZE = 200

function formatDbError(code: string | undefined, message: string): string {
  return code ? `[${code}] ${message}` : message
}

function mapLecture(row: Record<string, unknown>): Lecture {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    semester_id: String(row.semester_id),
    subject_id: String(row.subject_id),
    timetable_entry_id: row.timetable_entry_id ? String(row.timetable_entry_id) : null,
    lecture_date: String(row.lecture_date),
    start_time: row.start_time ? normalizeTimeToHHMM(String(row.start_time)) : null,
    end_time: row.end_time ? normalizeTimeToHHMM(String(row.end_time)) : null,
    is_extra: Boolean(row.is_extra),
    status: String(row.status) as LectureStatus,
    notes: row.notes ? String(row.notes) : null,
    created_at: String(row.created_at),
  }
}

export async function listLectures(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<Lecture[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('lectures')
    .select(LECTURE_COLUMNS)
    .eq('user_id', userId)
    .eq('semester_id', semesterId)
    .order('lecture_date', { ascending: false })
    .order('start_time', { ascending: true })

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return {
    data: (data ?? []).map((row) => mapLecture(row as Record<string, unknown>)),
    error: null,
  }
}

/**
 * Generates missing scheduled lectures for the active semester:
 * - Always fetches fresh timetable_entries, holidays, and existing lectures first
 *   (aborts cleanly if any fetch fails so a failed holidays query never creates
 *   lectures on a holiday).
 * - Filters out existing (timetable_entry_id, lecture_date) pairs before plain
 *   batched .insert(...) calls (never uses .upsert({ onConflict }) because
 *   idx_lectures_unique_scheduled_instance is a partial unique index).
 */
export async function generateMissingLectures(
  userId: string,
  semester: Semester,
): Promise<ServiceResult<GeneratedLecturesResult>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const [timetableRes, holidaysRes, existingRes] = await Promise.all([
    listTimetableEntries(userId, semester.id),
    holidaysService.listHolidays(userId, semester.id),
    listLectures(userId, semester.id),
  ])

  if (timetableRes.error) {
    return { data: null, error: `Could not load timetable: ${timetableRes.error}` }
  }
  if (holidaysRes.error) {
    return { data: null, error: `Could not load holidays: ${holidaysRes.error}` }
  }
  if (existingRes.error) {
    return { data: null, error: `Could not load existing lectures: ${existingRes.error}` }
  }

  const timetableEntries = timetableRes.data ?? []
  const holidays = holidaysRes.data ?? []
  const existingLectures = existingRes.data ?? []

  if (timetableEntries.length === 0) {
    return {
      data: {
        insertedCount: 0,
        skippedExisting: 0,
        skippedHolidays: 0,
        lectures: existingLectures,
      },
      error: null,
    }
  }

  const plan = buildPlannedLectureCandidates(
    userId,
    semester,
    timetableEntries,
    holidays,
    existingLectures,
  )

  let insertedCount = 0
  let hitDuplicateRace = false

  for (let i = 0; i < plan.candidates.length; i += INSERT_CHUNK_SIZE) {
    const batch = plan.candidates.slice(i, i + INSERT_CHUNK_SIZE)
    const { error } = await supabase.from('lectures').insert(batch)

    if (error) {
      if (error.code === '23505') {
        hitDuplicateRace = true
        break
      }
      return { data: null, error: formatDbError(error.code, error.message) }
    }

    insertedCount += batch.length
  }

  const refreshed = await listLectures(userId, semester.id)
  if (refreshed.error) {
    return { data: null, error: refreshed.error }
  }

  if (hitDuplicateRace) {
    const nextLectures = refreshed.data ?? []
    const netInserted = Math.max(0, nextLectures.length - existingLectures.length)
    return {
      data: {
        insertedCount: netInserted,
        skippedExisting: plan.skippedExisting,
        skippedHolidays: plan.skippedHolidays,
        lectures: nextLectures,
      },
      error: null,
    }
  }

  return {
    data: {
      insertedCount,
      skippedExisting: plan.skippedExisting,
      skippedHolidays: plan.skippedHolidays,
      lectures: refreshed.data ?? [],
    },
    error: null,
  }
}

export async function createExtraLecture(
  userId: string,
  input: ExtraLectureInput,
): Promise<ServiceResult<Lecture>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  if (!input.subject_id) return { data: null, error: 'Select a subject.' }
  if (!input.lecture_date) return { data: null, error: 'Select a date.' }

  const start = input.start_time ? normalizeTimeToHHMM(input.start_time) : null
  const end = input.end_time ? normalizeTimeToHHMM(input.end_time) : null
  if (start && end && end <= start) {
    return { data: null, error: 'End time must be after start time.' }
  }

  // Always force is_extra: true and timetable_entry_id: null for extra classes.
  const { data, error } = await supabase
    .from('lectures')
    .insert({
      user_id: userId,
      semester_id: input.semester_id,
      subject_id: input.subject_id,
      timetable_entry_id: null,
      lecture_date: input.lecture_date,
      start_time: start,
      end_time: end,
      is_extra: true,
      status: input.status,
      notes: input.notes?.trim() || null,
    })
    .select(LECTURE_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapLecture(data as Record<string, unknown>), error: null }
}

export async function updateLectureStatus(
  userId: string,
  lectureId: string,
  status: LectureStatus,
): Promise<ServiceResult<Lecture>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('lectures')
    .update({ status })
    .eq('id', lectureId)
    .eq('user_id', userId)
    .select(LECTURE_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapLecture(data as Record<string, unknown>), error: null }
}

export async function updateLectureNotes(
  userId: string,
  lectureId: string,
  notes: string | null,
): Promise<ServiceResult<Lecture>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('lectures')
    .update({ notes: notes?.trim() || null })
    .eq('id', lectureId)
    .eq('user_id', userId)
    .select(LECTURE_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapLecture(data as Record<string, unknown>), error: null }
}

export async function deleteLecture(
  userId: string,
  lectureId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('lectures')
    .delete()
    .eq('id', lectureId)
    .eq('user_id', userId)

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: null, error: null }
}

/**
 * Marks a date as a holiday/day off:
 * 1. Inserts the holiday row first.
 * 2. Cancels ONLY scheduled non-extra 'pending' lectures on that date so
 *    historical present/absent/cancelled logs and extra classes stay untouched.
 * If step 2 fails after step 1 succeeds, returns both the holiday and a clear
 * partialError message so the caller can refresh state honestly.
 */
export async function markDayOff(
  userId: string,
  semesterId: string,
  holidayDate: string,
  title: string,
  type: HolidayType = 'day_off',
): Promise<ServiceResult<MarkDayOffResult>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const holidayRes = await holidaysService.createHoliday(userId, {
    semester_id: semesterId,
    holiday_date: holidayDate,
    title,
    type,
  })

  if (holidayRes.error || !holidayRes.data) {
    return { data: null, error: holidayRes.error ?? 'Could not save holiday.' }
  }

  const holiday = holidayRes.data

  const { data: cancelledRows, error: cancelError } = await supabase
    .from('lectures')
    .update({
      status: 'cancelled',
      notes: `Day off: ${holiday.title}`,
    })
    .eq('user_id', userId)
    .eq('semester_id', semesterId)
    .eq('lecture_date', holidayDate)
    .eq('is_extra', false)
    .eq('status', 'pending')
    .select('id')

  if (cancelError) {
    const partialError = `Holiday "${holiday.title}" was saved for ${holidayDate}, but pending lectures could not be cancelled: ${formatDbError(cancelError.code, cancelError.message)}`
    return {
      data: {
        holiday,
        cancelledCount: 0,
        partialError,
      },
      error: partialError,
    }
  }

  return {
    data: {
      holiday,
      cancelledCount: cancelledRows?.length ?? 0,
      partialError: null,
    },
    error: null,
  }
}
