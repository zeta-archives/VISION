import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from './AuthContext'
import * as holidaysService from '../services/holidays'
import * as semestersService from '../services/semesters'
import * as subjectsService from '../services/subjects'
import * as timetableService from '../services/timetable'
import type {
  Holiday,
  HolidayInput,
  Semester,
  SemesterInput,
  ServiceResult,
  Subject,
  SubjectInput,
  TimetableEntry,
  TimetableEntryInput,
} from '../types/academic'

type AcademicContextValue = {
  semesters: Semester[]
  activeSemester: Semester | null
  subjects: Subject[]
  timetableEntries: TimetableEntry[]
  holidays: Holiday[]
  loadingSemesters: boolean
  loadingSemesterData: boolean
  error: string | null
  refreshSemesters: () => Promise<void>
  refreshSemesterData: () => Promise<void>
  createSemester: (input: SemesterInput) => Promise<ServiceResult<Semester>>
  updateSemester: (
    semesterId: string,
    input: Omit<SemesterInput, 'is_active'>,
  ) => Promise<ServiceResult<Semester>>
  setActiveSemester: (semesterId: string) => Promise<ServiceResult<Semester>>
  deleteSemester: (semesterId: string) => Promise<ServiceResult<null>>
  createSubject: (input: Omit<SubjectInput, 'semester_id'>) => Promise<ServiceResult<Subject>>
  updateSubject: (
    subjectId: string,
    input: Omit<SubjectInput, 'semester_id'>,
  ) => Promise<ServiceResult<Subject>>
  deleteSubject: (subjectId: string) => Promise<ServiceResult<null>>
  createTimetableEntry: (
    input: Omit<TimetableEntryInput, 'semester_id'>,
  ) => Promise<ServiceResult<TimetableEntry>>
  updateTimetableEntry: (
    entryId: string,
    input: Omit<TimetableEntryInput, 'semester_id'>,
  ) => Promise<ServiceResult<TimetableEntry>>
  deleteTimetableEntry: (entryId: string) => Promise<ServiceResult<null>>
  createHoliday: (input: Omit<HolidayInput, 'semester_id'>) => Promise<ServiceResult<Holiday>>
  updateHoliday: (
    holidayId: string,
    input: Omit<HolidayInput, 'semester_id'>,
  ) => Promise<ServiceResult<Holiday>>
  deleteHoliday: (holidayId: string) => Promise<ServiceResult<null>>
}

const AcademicContext = createContext<AcademicContextValue | null>(null)

function sortSemesters(list: Semester[]): Semester[] {
  return [...list].sort((a, b) => {
    if (a.is_active !== b.is_active) return a.is_active ? -1 : 1
    return b.start_date.localeCompare(a.start_date)
  })
}

export function AcademicProvider({ children }: { children: ReactNode }) {
  const { user, isConfigured } = useAuth()
  const userId = user?.id ?? null

  const [semesters, setSemesters] = useState<Semester[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [timetableEntries, setTimetableEntries] = useState<TimetableEntry[]>([])
  const [holidays, setHolidays] = useState<Holiday[]>([])
  const [loadingSemesters, setLoadingSemesters] = useState(false)
  const [loadingSemesterData, setLoadingSemesterData] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activeSemester = useMemo(
    () => semesters.find((sem) => sem.is_active) ?? null,
    [semesters],
  )
  const activeSemesterId = activeSemester?.id ?? null

  const refreshSemesters = useCallback(async () => {
    if (!isConfigured || !userId) {
      setSemesters([])
      return
    }
    setLoadingSemesters(true)
    const result = await semestersService.listSemesters(userId)
    setLoadingSemesters(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setError(null)
    setSemesters(result.data ?? [])
  }, [isConfigured, userId])

  useEffect(() => {
    if (!isConfigured || !userId) {
      setSemesters([])
      setSubjects([])
      setTimetableEntries([])
      setHolidays([])
      setError(null)
      setLoadingSemesters(false)
      setLoadingSemesterData(false)
      return
    }

    let cancelled = false
    setLoadingSemesters(true)

    semestersService.listSemesters(userId).then((result) => {
      if (cancelled) return
      setLoadingSemesters(false)
      if (result.error) {
        setError(result.error)
        return
      }
      setError(null)
      setSemesters(result.data ?? [])
    })

    return () => {
      cancelled = true
    }
  }, [isConfigured, userId])

  const refreshSemesterData = useCallback(async () => {
    if (!isConfigured || !userId || !activeSemesterId) {
      setSubjects([])
      setTimetableEntries([])
      setHolidays([])
      return
    }

    setLoadingSemesterData(true)
    const [subjectsRes, timetableRes, holidaysRes] = await Promise.all([
      subjectsService.listSubjects(userId, activeSemesterId),
      timetableService.listTimetableEntries(userId, activeSemesterId),
      holidaysService.listHolidays(userId, activeSemesterId),
    ])
    setLoadingSemesterData(false)

    const firstError = subjectsRes.error ?? timetableRes.error ?? holidaysRes.error
    if (firstError) {
      setError(firstError)
      return
    }
    setError(null)
    setSubjects(subjectsRes.data ?? [])
    setTimetableEntries(timetableRes.data ?? [])
    setHolidays(holidaysRes.data ?? [])
  }, [isConfigured, userId, activeSemesterId])

  useEffect(() => {
    if (!isConfigured || !userId || !activeSemesterId) {
      setSubjects([])
      setTimetableEntries([])
      setHolidays([])
      setLoadingSemesterData(false)
      return
    }

    let cancelled = false
    setLoadingSemesterData(true)

    Promise.all([
      subjectsService.listSubjects(userId, activeSemesterId),
      timetableService.listTimetableEntries(userId, activeSemesterId),
      holidaysService.listHolidays(userId, activeSemesterId),
    ]).then(([subjectsRes, timetableRes, holidaysRes]) => {
      if (cancelled) return
      setLoadingSemesterData(false)

      const firstError = subjectsRes.error ?? timetableRes.error ?? holidaysRes.error
      if (firstError) {
        setError(firstError)
        return
      }
      setError(null)
      setSubjects(subjectsRes.data ?? [])
      setTimetableEntries(timetableRes.data ?? [])
      setHolidays(holidaysRes.data ?? [])
    })

    return () => {
      cancelled = true
    }
  }, [isConfigured, userId, activeSemesterId])

  // --- Semesters ---
  const createSemester = useCallback(
    async (input: SemesterInput): Promise<ServiceResult<Semester>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }

      // Default the user's very first semester to active.
      const shouldActivate = semesters.length === 0 ? true : Boolean(input.is_active)
      const result = await semestersService.createSemester(userId, {
        ...input,
        is_active: shouldActivate,
      })

      if (result.error || !result.data) {
        if (shouldActivate) {
          // Keep UI honest if deactivation ran before an insert failure.
          await refreshSemesters()
        }
        return result
      }

      const created = result.data
      setSemesters((prev) => {
        const base = created.is_active ? prev.map((s) => ({ ...s, is_active: false })) : prev
        return sortSemesters([...base, created])
      })
      return result
    },
    [userId, semesters.length, refreshSemesters],
  )

  const updateSemester = useCallback(
    async (
      semesterId: string,
      input: Omit<SemesterInput, 'is_active'>,
    ): Promise<ServiceResult<Semester>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await semestersService.updateSemester(userId, semesterId, input)
      if (!result.error && result.data) {
        const updated = result.data
        setSemesters((prev) => sortSemesters(prev.map((s) => (s.id === updated.id ? updated : s))))
      }
      return result
    },
    [userId],
  )

  const setActiveSemester = useCallback(
    async (semesterId: string): Promise<ServiceResult<Semester>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await semestersService.setActiveSemester(userId, semesterId)
      if (result.error || !result.data) {
        // Re-fetch so UI reflects actual DB active state if switching failed mid-way.
        await refreshSemesters()
        return result
      }
      const activated = result.data
      setSemesters((prev) =>
        sortSemesters(
          prev.map((s) => ({
            ...s,
            is_active: s.id === activated.id,
          })),
        ),
      )
      return result
    },
    [userId, refreshSemesters],
  )

  const deleteSemester = useCallback(
    async (semesterId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await semestersService.deleteSemester(userId, semesterId)
      if (!result.error) {
        setSemesters((prev) => prev.filter((s) => s.id !== semesterId))
        if (activeSemesterId === semesterId) {
          setSubjects([])
          setTimetableEntries([])
          setHolidays([])
        }
      }
      return result
    },
    [userId, activeSemesterId],
  )

  // --- Subjects ---
  const createSubject = useCallback(
    async (input: Omit<SubjectInput, 'semester_id'>): Promise<ServiceResult<Subject>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }
      const result = await subjectsService.createSubject(userId, {
        ...input,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        const created = result.data
        setSubjects((prev) => [...prev, created].sort((a, b) => a.code.localeCompare(b.code)))
      }
      return result
    },
    [userId, activeSemesterId],
  )

  const updateSubject = useCallback(
    async (
      subjectId: string,
      input: Omit<SubjectInput, 'semester_id'>,
    ): Promise<ServiceResult<Subject>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await subjectsService.updateSubject(userId, subjectId, input)
      if (!result.error && result.data) {
        const updated = result.data
        setSubjects((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s)).sort((a, b) => a.code.localeCompare(b.code)),
        )
      }
      return result
    },
    [userId],
  )

  const deleteSubject = useCallback(
    async (subjectId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await subjectsService.deleteSubject(userId, subjectId)
      if (!result.error) {
        setSubjects((prev) => prev.filter((s) => s.id !== subjectId))
        setTimetableEntries((prev) => prev.filter((t) => t.subject_id !== subjectId))
      }
      return result
    },
    [userId],
  )

  // --- Timetable ---
  const createTimetableEntry = useCallback(
    async (
      input: Omit<TimetableEntryInput, 'semester_id'>,
    ): Promise<ServiceResult<TimetableEntry>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }
      const result = await timetableService.createTimetableEntry(userId, {
        ...input,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        const created = result.data
        setTimetableEntries((prev) =>
          [...prev, created].sort(
            (a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time),
          ),
        )
      }
      return result
    },
    [userId, activeSemesterId],
  )

  const updateTimetableEntry = useCallback(
    async (
      entryId: string,
      input: Omit<TimetableEntryInput, 'semester_id'>,
    ): Promise<ServiceResult<TimetableEntry>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await timetableService.updateTimetableEntry(userId, entryId, input)
      if (!result.error && result.data) {
        const updated = result.data
        setTimetableEntries((prev) =>
          prev
            .map((t) => (t.id === updated.id ? updated : t))
            .sort((a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time)),
        )
      }
      return result
    },
    [userId],
  )

  const deleteTimetableEntry = useCallback(
    async (entryId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await timetableService.deleteTimetableEntry(userId, entryId)
      if (!result.error) {
        setTimetableEntries((prev) => prev.filter((t) => t.id !== entryId))
      }
      return result
    },
    [userId],
  )

  // --- Holidays ---
  const createHoliday = useCallback(
    async (input: Omit<HolidayInput, 'semester_id'>): Promise<ServiceResult<Holiday>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }
      const result = await holidaysService.createHoliday(userId, {
        ...input,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        const created = result.data
        setHolidays((prev) =>
          [...prev, created].sort((a, b) => a.holiday_date.localeCompare(b.holiday_date)),
        )
      }
      return result
    },
    [userId, activeSemesterId],
  )

  const updateHoliday = useCallback(
    async (
      holidayId: string,
      input: Omit<HolidayInput, 'semester_id'>,
    ): Promise<ServiceResult<Holiday>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await holidaysService.updateHoliday(userId, holidayId, input)
      if (!result.error && result.data) {
        const updated = result.data
        setHolidays((prev) =>
          prev
            .map((h) => (h.id === updated.id ? updated : h))
            .sort((a, b) => a.holiday_date.localeCompare(b.holiday_date)),
        )
      }
      return result
    },
    [userId],
  )

  const deleteHoliday = useCallback(
    async (holidayId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await holidaysService.deleteHoliday(userId, holidayId)
      if (!result.error) {
        setHolidays((prev) => prev.filter((h) => h.id !== holidayId))
      }
      return result
    },
    [userId],
  )

  const value = useMemo<AcademicContextValue>(
    () => ({
      semesters,
      activeSemester,
      subjects,
      timetableEntries,
      holidays,
      loadingSemesters,
      loadingSemesterData,
      error,
      refreshSemesters,
      refreshSemesterData,
      createSemester,
      updateSemester,
      setActiveSemester,
      deleteSemester,
      createSubject,
      updateSubject,
      deleteSubject,
      createTimetableEntry,
      updateTimetableEntry,
      deleteTimetableEntry,
      createHoliday,
      updateHoliday,
      deleteHoliday,
    }),
    [
      semesters,
      activeSemester,
      subjects,
      timetableEntries,
      holidays,
      loadingSemesters,
      loadingSemesterData,
      error,
      refreshSemesters,
      refreshSemesterData,
      createSemester,
      updateSemester,
      setActiveSemester,
      deleteSemester,
      createSubject,
      updateSubject,
      deleteSubject,
      createTimetableEntry,
      updateTimetableEntry,
      deleteTimetableEntry,
      createHoliday,
      updateHoliday,
      deleteHoliday,
    ],
  )

  return <AcademicContext.Provider value={value}>{children}</AcademicContext.Provider>
}

export function useAcademic(): AcademicContextValue {
  const ctx = useContext(AcademicContext)
  if (!ctx) {
    throw new Error('useAcademic must be used within an AcademicProvider')
  }
  return ctx
}
