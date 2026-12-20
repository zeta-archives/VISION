import { normalizeTimeToHHMM } from '../services/timetable'
import type { DayOfWeek, Holiday, Lecture, Semester, TimetableEntry } from '../types/academic'

export type LectureInsertCandidate = {
  user_id: string
  semester_id: string
  subject_id: string
  timetable_entry_id: string
  lecture_date: string
  start_time: string
  end_time: string
  is_extra: false
  status: 'pending'
  notes: null
}

export type LectureGenerationPlan = {
  candidates: LectureInsertCandidate[]
  skippedExisting: number
  skippedHolidays: number
}

/** Parses a 'YYYY-MM-DD' string into a local-midnight Date (never UTC). */
export function parseLocalDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

/** Formats a local Date as 'YYYY-MM-DD' without UTC/toISOString timezone shifts. */
export function formatLocalDateISO(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Returns today's date as local 'YYYY-MM-DD'. */
export function getTodayLocalISO(): string {
  return formatLocalDateISO(new Date())
}

/** Formats 'YYYY-MM-DD' for display using local Date construction (never UTC). */
export function formatLocalDateDisplay(isoDate: string): string {
  const date = parseLocalDate(isoDate)
  if (!date) return isoDate
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

/**
 * Pure, idempotent planned-lecture generator:
 * - Walks semester.start_date..semester.end_date using local YYYY-MM-DD arithmetic
 * - Matches Mon–Fri (1..5) against recurring timetable entries
 * - Skips any date present in holidays (public, college, personal, day_off)
 * - Supports multiple distinct slots of the same subject on the same day
 * - Skips already-existing (timetable_entry_id, lecture_date) pairs so user-marked
 *   present/absent/cancelled/pending/extra rows are never overwritten or duplicated
 */
export function buildPlannedLectureCandidates(
  userId: string,
  semester: Pick<Semester, 'id' | 'start_date' | 'end_date'>,
  timetableEntries: TimetableEntry[],
  holidays: Pick<Holiday, 'holiday_date'>[],
  existingLectures: Pick<Lecture, 'timetable_entry_id' | 'lecture_date' | 'is_extra'>[],
): LectureGenerationPlan {
  const start = parseLocalDate(semester.start_date)
  const end = parseLocalDate(semester.end_date)
  if (!start || !end || end < start || timetableEntries.length === 0) {
    return { candidates: [], skippedExisting: 0, skippedHolidays: 0 }
  }

  const holidayDates = new Set(holidays.map((h) => h.holiday_date))
  const existingKeys = new Set<string>()
  for (const lec of existingLectures) {
    if (!lec.is_extra && lec.timetable_entry_id) {
      existingKeys.add(`${lec.timetable_entry_id}::${lec.lecture_date}`)
    }
  }

  const entriesByDay = new Map<DayOfWeek, TimetableEntry[]>()
  for (const entry of timetableEntries) {
    const list = entriesByDay.get(entry.day_of_week) ?? []
    list.push(entry)
    entriesByDay.set(entry.day_of_week, list)
  }

  const candidates: LectureInsertCandidate[] = []
  let skippedExisting = 0
  let skippedHolidays = 0

  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate())
  while (cursor <= end) {
    const jsDay = cursor.getDay() // 0=Sun, 1=Mon..5=Fri, 6=Sat
    if (jsDay >= 1 && jsDay <= 5) {
      const iso = formatLocalDateISO(cursor)
      const dayEntries = entriesByDay.get(jsDay as DayOfWeek) ?? []

      if (dayEntries.length > 0) {
        if (holidayDates.has(iso)) {
          skippedHolidays += dayEntries.length
        } else {
          for (const entry of dayEntries) {
            const key = `${entry.id}::${iso}`
            if (existingKeys.has(key)) {
              skippedExisting += 1
              continue
            }
            candidates.push({
              user_id: userId,
              semester_id: semester.id,
              subject_id: entry.subject_id,
              timetable_entry_id: entry.id,
              lecture_date: iso,
              start_time: normalizeTimeToHHMM(entry.start_time),
              end_time: normalizeTimeToHHMM(entry.end_time),
              is_extra: false,
              status: 'pending',
              notes: null,
            })
            existingKeys.add(key)
          }
        }
      }
    }

    cursor.setDate(cursor.getDate() + 1)
  }

  return { candidates, skippedExisting, skippedHolidays }
}
