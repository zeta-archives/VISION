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
import * as lecturesService from '../services/lectures'
import * as semestersService from '../services/semesters'
import * as subjectsService from '../services/subjects'
import * as timetableService from '../services/timetable'
import type {
  AcademicSectionErrors,
  ExtraLectureInput,
  GeneratedLecturesResult,
  Holiday,
  HolidayInput,
  HolidayType,
  Lecture,
  LectureStatus,
  MarkDayOffResult,
  Semester,
  SemesterInput,
  ServiceResult,
  Subject,
  SubjectInput,
  TimetableEntry,
  TimetableEntryInput,
} from '../types/academic'

const EMPTY_SECTION_ERRORS: AcademicSectionErrors = {
  semesters: null,
  subjects: null,
  timetable: null,
  holidays: null,
  lectures: null,
}

type AcademicContextValue = {
  semesters: Semester[]
  activeSemester: Semester | null
  subjects: Subject[]
  timetableEntries: TimetableEntry[]
  holidays: Holiday[]
  lectures: Lecture[]
  loadingSemesters: boolean
  loadingSemesterData: boolean
  loadingLectures: boolean
  error: string | null
  sectionErrors: AcademicSectionErrors
  refreshSemesters: () => Promise<void>
  refreshSemesterData: () => Promise<void>
  refreshLectures: () => Promise<void>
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
  generateMissingLectures: () => Promise<ServiceResult<GeneratedLecturesResult>>
  createExtraLecture: (
    input: Omit<ExtraLectureInput, 'semester_id'>,
  ) => Promise<ServiceResult<Lecture>>
  updateLectureStatus: (lectureId: string, status: LectureStatus) => Promise<ServiceResult<Lecture>>
  updateLectureNotes: (lectureId: string, notes: string | null) => Promise<ServiceResult<Lecture>>
  deleteLecture: (lectureId: string) => Promise<ServiceResult<null>>
  markDayOff: (
    holidayDate: string,
    title: string,
    type?: HolidayType,
  ) => Promise<ServiceResult<MarkDayOffResult>>
}

const AcademicContext = createContext<AcademicContextValue | null>(null)

function sortSemesters(list: Semester[]): Semester[] {
  return [...list].sort((a, b) => {
    if (a.is_active !== b.is_active) return a.is_active ? -1 : 1
    return b.start_date.localeCompare(a.start_date)
  })
}

function sortLectures(list: Lecture[]): Lecture[] {
  return [...list].sort((a, b) => {
    const byDate = b.lecture_date.localeCompare(a.lecture_date)
    if (byDate !== 0) return byDate
    return (a.start_time ?? '').localeCompare(b.start_time ?? '')
  })
}

export function AcademicProvider({ children }: { children: ReactNode }) {
  const { user, isConfigured } = useAuth()
  const userId = user?.id ?? null

  const [semesters, setSemesters] = useState<Semester[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [timetableEntries, setTimetableEntries] = useState<TimetableEntry[]>([])
  const [holidays, setHolidays] = useState<Holiday[]>([])
  const [lectures, setLectures] = useState<Lecture[]>([])
  const [loadingSemesters, setLoadingSemesters] = useState(false)
  const [loadingSemesterData, setLoadingSemesterData] = useState(false)
  const [loadingLectures, setLoadingLectures] = useState(false)
  const [sectionErrors, setSectionErrors] = useState<AcademicSectionErrors>(EMPTY_SECTION_ERRORS)

  const activeSemester = useMemo(
    () => semesters.find((sem) => sem.is_active) ?? null,
    [semesters],
  )
  const activeSemesterId = activeSemester?.id ?? null

  const error = useMemo(
    () =>
      sectionErrors.semesters ??
      sectionErrors.subjects ??
      sectionErrors.timetable ??
      sectionErrors.holidays ??
      sectionErrors.lectures ??
      null,
    [sectionErrors],
  )

  const refreshSemesters = useCallback(async () => {
    if (!isConfigured || !userId) {
      setSemesters([])
      return
    }
    setLoadingSemesters(true)
    const result = await semestersService.listSemesters(userId)
    setLoadingSemesters(false)
    if (result.error) {
      setSectionErrors((prev) => ({ ...prev, semesters: result.error }))
      return
    }
    setSectionErrors((prev) => ({ ...prev, semesters: null }))
    setSemesters(result.data ?? [])
  }, [isConfigured, userId])

  useEffect(() => {
    if (!isConfigured || !userId) {
      setSemesters([])
      setSubjects([])
      setTimetableEntries([])
      setHolidays([])
      setLectures([])
      setSectionErrors(EMPTY_SECTION_ERRORS)
      setLoadingSemesters(false)
      setLoadingSemesterData(false)
      setLoadingLectures(false)
      return
    }

    let cancelled = false
    setLoadingSemesters(true)

    semestersService.listSemesters(userId).then((result) => {
      if (cancelled) return
      setLoadingSemesters(false)
      if (result.error) {
        setSectionErrors((prev) => ({ ...prev, semesters: result.error }))
        return
      }
      setSectionErrors((prev) => ({ ...prev, semesters: null }))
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
      setLectures([])
      setSectionErrors((prev) => ({
        ...prev,
        subjects: null,
        timetable: null,
        holidays: null,
        lectures: null,
      }))
      return
    }

    setLoadingSemesterData(true)
    setLoadingLectures(true)

    const [subjectsRes, timetableRes, holidaysRes, lecturesRes] = await Promise.all([
      subjectsService.listSubjects(userId, activeSemesterId),
      timetableService.listTimetableEntries(userId, activeSemesterId),
      holidaysService.listHolidays(userId, activeSemesterId),
      lecturesService.listLectures(userId, activeSemesterId),
    ])

    setLoadingSemesterData(false)
    setLoadingLectures(false)

    // Update each table independently so a single query failure never blocks the others.
    setSectionErrors((prev) => ({
      ...prev,
      subjects: subjectsRes.error,
      timetable: timetableRes.error,
      holidays: holidaysRes.error,
      lectures: lecturesRes.error,
    }))

    if (!subjectsRes.error) setSubjects(subjectsRes.data ?? [])
    if (!timetableRes.error) setTimetableEntries(timetableRes.data ?? [])
    if (!holidaysRes.error) setHolidays(holidaysRes.data ?? [])
    if (!lecturesRes.error) setLectures(lecturesRes.data ?? [])
  }, [isConfigured, userId, activeSemesterId])

  const refreshLectures = useCallback(async () => {
    if (!isConfigured || !userId || !activeSemesterId) {
      setLectures([])
      return
    }
    setLoadingLectures(true)
    const res = await lecturesService.listLectures(userId, activeSemesterId)
    setLoadingLectures(false)
    setSectionErrors((prev) => ({ ...prev, lectures: res.error }))
    if (!res.error) setLectures(res.data ?? [])
  }, [isConfigured, userId, activeSemesterId])

  useEffect(() => {
    if (!isConfigured || !userId || !activeSemesterId) {
      setSubjects([])
      setTimetableEntries([])
      setHolidays([])
      setLectures([])
      setLoadingSemesterData(false)
      setLoadingLectures(false)
      setSectionErrors((prev) => ({
        ...prev,
        subjects: null,
        timetable: null,
        holidays: null,
        lectures: null,
      }))
      return
    }

    let cancelled = false
    setLoadingSemesterData(true)
    setLoadingLectures(true)

    Promise.all([
      subjectsService.listSubjects(userId, activeSemesterId),
      timetableService.listTimetableEntries(userId, activeSemesterId),
      holidaysService.listHolidays(userId, activeSemesterId),
      lecturesService.listLectures(userId, activeSemesterId),
    ]).then(([subjectsRes, timetableRes, holidaysRes, lecturesRes]) => {
      if (cancelled) return
      setLoadingSemesterData(false)
      setLoadingLectures(false)

      // Update each resource independently so one error never wipes out the rest.
      setSectionErrors((prev) => ({
        ...prev,
        subjects: subjectsRes.error,
        timetable: timetableRes.error,
        holidays: holidaysRes.error,
        lectures: lecturesRes.error,
      }))

      if (!subjectsRes.error) setSubjects(subjectsRes.data ?? [])
      if (!timetableRes.error) setTimetableEntries(timetableRes.data ?? [])
      if (!holidaysRes.error) setHolidays(holidaysRes.data ?? [])
      if (!lecturesRes.error) setLectures(lecturesRes.data ?? [])
    })

    return () => {
      cancelled = true
    }
  }, [isConfigured, userId, activeSemesterId])

  // --- Semesters ---
  const createSemester = useCallback(
    async (input: SemesterInput): Promise<ServiceResult<Semester>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }

      // Automatically activate whenever no semester is currently active.
      const shouldActivate = !activeSemester ? true : Boolean(input.is_active)
      const result = await semestersService.createSemester(userId, {
        ...input,
        is_active: shouldActivate,
      })

      if (result.error || !result.data) {
        if (shouldActivate) {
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
    [userId, activeSemester, refreshSemesters],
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
          setLectures([])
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
        setSectionErrors((prev) => ({ ...prev, subjects: null }))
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
          prev
            .map((s) => (s.id === updated.id ? updated : s))
            .sort((a, b) => a.code.localeCompare(b.code)),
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
        setLectures((prev) => prev.filter((l) => l.subject_id !== subjectId))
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
        setSectionErrors((prev) => ({ ...prev, timetable: null }))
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
        setSectionErrors((prev) => ({ ...prev, holidays: null }))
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

  // --- Lectures ---
  const generateMissingLectures = useCallback(async (): Promise<
    ServiceResult<GeneratedLecturesResult>
  > => {
    if (!userId) return { data: null, error: 'You must be signed in.' }
    if (!activeSemester) return { data: null, error: 'Create or activate a semester first.' }
    const result = await lecturesService.generateMissingLectures(userId, activeSemester)
    if (result.error) {
      setSectionErrors((prev) => ({ ...prev, lectures: result.error }))
      return result
    }
    if (result.data) {
      setLectures(sortLectures(result.data.lectures))
      setSectionErrors((prev) => ({ ...prev, lectures: null }))
    }
    return result
  }, [userId, activeSemester])

  const createExtraLecture = useCallback(
    async (input: Omit<ExtraLectureInput, 'semester_id'>): Promise<ServiceResult<Lecture>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }
      const result = await lecturesService.createExtraLecture(userId, {
        ...input,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        setLectures((prev) => sortLectures([...prev, result.data!]))
      }
      return result
    },
    [userId, activeSemesterId],
  )

  const updateLectureStatus = useCallback(
    async (lectureId: string, status: LectureStatus): Promise<ServiceResult<Lecture>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await lecturesService.updateLectureStatus(userId, lectureId, status)
      if (!result.error && result.data) {
        const updated = result.data
        setLectures((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
      }
      return result
    },
    [userId],
  )

  const updateLectureNotes = useCallback(
    async (lectureId: string, notes: string | null): Promise<ServiceResult<Lecture>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await lecturesService.updateLectureNotes(userId, lectureId, notes)
      if (!result.error && result.data) {
        const updated = result.data
        setLectures((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
      }
      return result
    },
    [userId],
  )

  const deleteLecture = useCallback(
    async (lectureId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await lecturesService.deleteLecture(userId, lectureId)
      if (!result.error) {
        setLectures((prev) => prev.filter((l) => l.id !== lectureId))
      }
      return result
    },
    [userId],
  )

  const markDayOff = useCallback(
    async (
      holidayDate: string,
      title: string,
      type: HolidayType = 'day_off',
    ): Promise<ServiceResult<MarkDayOffResult>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }

      const result = await lecturesService.markDayOff(userId, activeSemesterId, holidayDate, title, type)

      // Always refresh both holidays and lectures when a holiday was inserted
      // (even on partial error cancelling pending lectures) so UI state stays honest.
      if (result.data?.holiday) {
        const [holRes, lecRes] = await Promise.all([
          holidaysService.listHolidays(userId, activeSemesterId),
          lecturesService.listLectures(userId, activeSemesterId),
        ])
        if (!holRes.error) setHolidays(holRes.data ?? [])
        if (!lecRes.error) setLectures(lecRes.data ?? [])
      }

      return result
    },
    [userId, activeSemesterId],
  )

  const value = useMemo<AcademicContextValue>(
    () => ({
      semesters,
      activeSemester,
      subjects,
      timetableEntries,
      holidays,
      lectures,
      loadingSemesters,
      loadingSemesterData,
      loadingLectures,
      error,
      sectionErrors,
      refreshSemesters,
      refreshSemesterData,
      refreshLectures,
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
      generateMissingLectures,
      createExtraLecture,
      updateLectureStatus,
      updateLectureNotes,
      deleteLecture,
      markDayOff,
    }),
    [
      semesters,
      activeSemester,
      subjects,
      timetableEntries,
      holidays,
      lectures,
      loadingSemesters,
      loadingSemesterData,
      loadingLectures,
      error,
      sectionErrors,
      refreshSemesters,
      refreshSemesterData,
      refreshLectures,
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
      generateMissingLectures,
      createExtraLecture,
      updateLectureStatus,
      updateLectureNotes,
      deleteLecture,
      markDayOff,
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
