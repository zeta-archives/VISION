export type HolidayType = 'public' | 'college' | 'personal' | 'day_off'

export type DayOfWeek = 1 | 2 | 3 | 4 | 5

export type Semester = {
  id: string
  user_id: string
  name: string
  start_date: string
  end_date: string
  mid_sem_start: string | null
  end_sem_start: string | null
  is_active: boolean
  created_at: string
}

export type SemesterInput = {
  name: string
  start_date: string
  end_date: string
  mid_sem_start: string | null
  end_sem_start: string | null
  is_active?: boolean
}

export type Subject = {
  id: string
  user_id: string
  semester_id: string
  name: string
  code: string
  credits: number
  min_attendance_pct: number
  color: string
  faculty: string | null
  room: string | null
  created_at: string
}

export type SubjectInput = {
  semester_id: string
  name: string
  code: string
  credits: number
  min_attendance_pct: number
  color: string
  faculty: string | null
  room: string | null
}

export type TimetableEntry = {
  id: string
  user_id: string
  semester_id: string
  subject_id: string
  day_of_week: DayOfWeek
  start_time: string // Normalized HH:MM
  end_time: string // Normalized HH:MM
  room: string | null
  created_at: string
}

export type TimetableEntryInput = {
  semester_id: string
  subject_id: string
  day_of_week: DayOfWeek
  start_time: string
  end_time: string
  room: string | null
}

export type Holiday = {
  id: string
  user_id: string
  semester_id: string
  holiday_date: string
  title: string
  type: HolidayType
  created_at: string
}

export type HolidayInput = {
  semester_id: string
  holiday_date: string
  title: string
  type: HolidayType
}

export type ServiceResult<T = void> = {
  data: T | null
  error: string | null
}

export const SUBJECT_COLOR_PRESETS = [
  '#6EE755',
  '#4CE0F5',
  '#F7C948',
  '#FF7B72',
  '#A7F3A0',
  '#93C5FD',
  '#C4B5FD',
  '#FDBA74',
] as const
