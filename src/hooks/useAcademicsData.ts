import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAcademic } from '../contexts/AcademicContext'
import { useAuth } from '../contexts/AuthContext'
import * as assessmentsService from '../services/assessments'
import * as revisionsService from '../services/revisions'
import * as syllabusService from '../services/syllabus'
import type {
  AcademicsSectionErrors,
  Assessment,
  AssessmentInput,
  Revision,
  RevisionInput,
  ServiceResult,
  SyllabusTopic,
  SyllabusTopicInput,
  SyllabusUnit,
  SyllabusUnitInput,
  TopicStatus,
} from '../types/academic'

const EMPTY_ERRORS: AcademicsSectionErrors = {
  units: null,
  topics: null,
  revisions: null,
  assessments: null,
}

function sortUnits(list: SyllabusUnit[]): SyllabusUnit[] {
  return [...list].sort(
    (a, b) => Number(a.sort_order) - Number(b.sort_order) || a.created_at.localeCompare(b.created_at),
  )
}

function sortTopics(list: SyllabusTopic[]): SyllabusTopic[] {
  return [...list].sort(
    (a, b) => Number(a.sort_order) - Number(b.sort_order) || a.created_at.localeCompare(b.created_at),
  )
}

function sortAssessments(list: Assessment[]): Assessment[] {
  return [...list].sort((a, b) => {
    const ad = a.assessment_date ?? ''
    const bd = b.assessment_date ?? ''
    if (ad !== bd) return bd.localeCompare(ad)
    return b.created_at.localeCompare(a.created_at)
  })
}

export function useAcademicsData() {
  const { user, isConfigured } = useAuth()
  const { activeSemester, subjects } = useAcademic()

  const userId = user?.id ?? null
  const activeSemesterId = activeSemester?.id ?? null

  // Stable key prevents refetching when the subjects array reference changes with identical IDs.
  const subjectIdsKey = useMemo(
    () => subjects.map((s) => s.id).sort().join(','),
    [subjects],
  )

  const [units, setUnits] = useState<SyllabusUnit[]>([])
  const [topics, setTopics] = useState<SyllabusTopic[]>([])
  const [revisions, setRevisions] = useState<Revision[]>([])
  const [assessments, setAssessments] = useState<Assessment[]>([])

  const [loadingSyllabus, setLoadingSyllabus] = useState(false)
  const [loadingSemesterExtras, setLoadingSemesterExtras] = useState(false)
  const [sectionErrors, setSectionErrors] = useState<AcademicsSectionErrors>(EMPTY_ERRORS)

  // Fetch syllabus units & topics keyed by stable subjectIdsKey.
  useEffect(() => {
    if (!isConfigured || !userId || !activeSemesterId || !subjectIdsKey) {
      setUnits([])
      setTopics([])
      setLoadingSyllabus(false)
      setSectionErrors((prev) => ({ ...prev, units: null, topics: null }))
      return
    }

    const ids = subjectIdsKey.split(',').filter(Boolean)
    let cancelled = false
    setLoadingSyllabus(true)

    Promise.all([
      syllabusService.listSyllabusUnits(userId, ids),
      syllabusService.listSyllabusTopics(userId, ids),
    ]).then(([unitsRes, topicsRes]) => {
      if (cancelled) return
      setLoadingSyllabus(false)

      // Independent error handling per table
      setSectionErrors((prev) => ({
        ...prev,
        units: unitsRes.error,
        topics: topicsRes.error,
      }))
      if (!unitsRes.error) setUnits(sortUnits(unitsRes.data ?? []))
      if (!topicsRes.error) setTopics(sortTopics(topicsRes.data ?? []))
    })

    return () => {
      cancelled = true
    }
  }, [isConfigured, userId, activeSemesterId, subjectIdsKey])

  // Fetch revisions & assessments keyed by activeSemesterId.
  useEffect(() => {
    if (!isConfigured || !userId || !activeSemesterId) {
      setRevisions([])
      setAssessments([])
      setLoadingSemesterExtras(false)
      setSectionErrors((prev) => ({ ...prev, revisions: null, assessments: null }))
      return
    }

    let cancelled = false
    setLoadingSemesterExtras(true)

    Promise.all([
      revisionsService.listRevisions(userId, activeSemesterId),
      assessmentsService.listAssessments(userId, activeSemesterId),
    ]).then(([revisionsRes, assessmentsRes]) => {
      if (cancelled) return
      setLoadingSemesterExtras(false)

      // Independent error handling per table
      setSectionErrors((prev) => ({
        ...prev,
        revisions: revisionsRes.error,
        assessments: assessmentsRes.error,
      }))
      if (!revisionsRes.error) setRevisions(revisionsService.sortRevisions(revisionsRes.data ?? []))
      if (!assessmentsRes.error) setAssessments(sortAssessments(assessmentsRes.data ?? []))
    })

    return () => {
      cancelled = true
    }
  }, [isConfigured, userId, activeSemesterId])

  // --- Units ---
  const createUnit = useCallback(
    async (input: SyllabusUnitInput): Promise<ServiceResult<SyllabusUnit>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await syllabusService.createSyllabusUnit(userId, input)
      if (!result.error && result.data) {
        setUnits((prev) => sortUnits([...prev, result.data!]))
        setSectionErrors((prev) => ({ ...prev, units: null }))
      }
      return result
    },
    [userId],
  )

  const updateUnit = useCallback(
    async (
      unitId: string,
      input: { title: string; sort_order: number },
    ): Promise<ServiceResult<SyllabusUnit>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await syllabusService.updateSyllabusUnit(userId, unitId, input)
      if (!result.error && result.data) {
        const updated = result.data
        setUnits((prev) => sortUnits(prev.map((u) => (u.id === updated.id ? updated : u))))
      }
      return result
    },
    [userId],
  )

  const deleteUnit = useCallback(
    async (unitId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await syllabusService.deleteSyllabusUnit(userId, unitId)
      if (!result.error) {
        const removedTopicIds = new Set(topics.filter((t) => t.unit_id === unitId).map((t) => t.id))
        setUnits((prev) => prev.filter((u) => u.id !== unitId))
        setTopics((prev) => prev.filter((t) => t.unit_id !== unitId))
        if (removedTopicIds.size > 0) {
          setRevisions((prev) => prev.filter((r) => !removedTopicIds.has(r.topic_id)))
        }
      }
      return result
    },
    [userId, topics],
  )

  // --- Topics (always derive subject_id from parent unit_id) ---
  const createTopic = useCallback(
    async (input: Omit<SyllabusTopicInput, 'subject_id'>): Promise<ServiceResult<SyllabusTopic>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const parentUnit = units.find((u) => u.id === input.unit_id)
      if (!parentUnit) return { data: null, error: 'Selected syllabus unit was not found.' }

      const result = await syllabusService.createSyllabusTopic(userId, {
        ...input,
        subject_id: parentUnit.subject_id,
      })
      if (!result.error && result.data) {
        setTopics((prev) => sortTopics([...prev, result.data!]))
        setSectionErrors((prev) => ({ ...prev, topics: null }))
      }
      return result
    },
    [userId, units],
  )

  const updateTopic = useCallback(
    async (
      topicId: string,
      input: Omit<SyllabusTopicInput, 'subject_id'>,
    ): Promise<ServiceResult<SyllabusTopic>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const parentUnit = units.find((u) => u.id === input.unit_id)
      if (!parentUnit) return { data: null, error: 'Selected syllabus unit was not found.' }

      const result = await syllabusService.updateSyllabusTopic(userId, topicId, {
        ...input,
        subject_id: parentUnit.subject_id,
      })
      if (!result.error && result.data) {
        const updated = result.data
        setTopics((prev) => sortTopics(prev.map((t) => (t.id === updated.id ? updated : t))))
      }
      return result
    },
    [userId, units],
  )

  const updateTopicStatus = useCallback(
    async (topicId: string, status: TopicStatus): Promise<ServiceResult<SyllabusTopic>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await syllabusService.updateSyllabusTopicStatus(userId, topicId, status)
      if (!result.error && result.data) {
        const updated = result.data
        setTopics((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
      }
      return result
    },
    [userId],
  )

  const deleteTopic = useCallback(
    async (topicId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await syllabusService.deleteSyllabusTopic(userId, topicId)
      if (!result.error) {
        setTopics((prev) => prev.filter((t) => t.id !== topicId))
        setRevisions((prev) => prev.filter((r) => r.topic_id !== topicId))
      }
      return result
    },
    [userId],
  )

  // --- Revisions (always derive semester_id from activeSemester and subject_id from topic) ---
  const createRevision = useCallback(
    async (
      input: Omit<RevisionInput, 'semester_id' | 'subject_id'>,
    ): Promise<ServiceResult<Revision>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }
      const topic = topics.find((t) => t.id === input.topic_id)
      if (!topic) return { data: null, error: 'Select a valid syllabus topic.' }

      const result = await revisionsService.createRevision(userId, {
        ...input,
        semester_id: activeSemesterId,
        subject_id: topic.subject_id,
      })
      if (!result.error && result.data) {
        setRevisions((prev) => revisionsService.sortRevisions([...prev, result.data!]))
        setSectionErrors((prev) => ({ ...prev, revisions: null }))
      }
      return result
    },
    [userId, activeSemesterId, topics],
  )

  const updateRevision = useCallback(
    async (
      revisionId: string,
      input: Omit<RevisionInput, 'semester_id' | 'subject_id'>,
    ): Promise<ServiceResult<Revision>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }
      const topic = topics.find((t) => t.id === input.topic_id)
      if (!topic) return { data: null, error: 'Select a valid syllabus topic.' }

      const result = await revisionsService.updateRevision(userId, revisionId, {
        ...input,
        semester_id: activeSemesterId,
        subject_id: topic.subject_id,
      })
      if (!result.error && result.data) {
        const updated = result.data
        setRevisions((prev) =>
          revisionsService.sortRevisions(prev.map((r) => (r.id === updated.id ? updated : r))),
        )
      }
      return result
    },
    [userId, activeSemesterId, topics],
  )

  const toggleRevisionCompleted = useCallback(
    async (revisionId: string, isCompleted: boolean): Promise<ServiceResult<Revision>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await revisionsService.toggleRevisionCompleted(userId, revisionId, isCompleted)
      if (!result.error && result.data) {
        const updated = result.data
        setRevisions((prev) =>
          revisionsService.sortRevisions(prev.map((r) => (r.id === updated.id ? updated : r))),
        )
      }
      return result
    },
    [userId],
  )

  const deleteRevision = useCallback(
    async (revisionId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await revisionsService.deleteRevision(userId, revisionId)
      if (!result.error) {
        setRevisions((prev) => prev.filter((r) => r.id !== revisionId))
      }
      return result
    },
    [userId],
  )

  // --- Assessments ---
  const createAssessment = useCallback(
    async (input: Omit<AssessmentInput, 'semester_id'>): Promise<ServiceResult<Assessment>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }

      const result = await assessmentsService.createAssessment(userId, {
        ...input,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        setAssessments((prev) => sortAssessments([...prev, result.data!]))
        setSectionErrors((prev) => ({ ...prev, assessments: null }))
      }
      return result
    },
    [userId, activeSemesterId],
  )

  const updateAssessment = useCallback(
    async (
      assessmentId: string,
      input: Omit<AssessmentInput, 'semester_id'>,
    ): Promise<ServiceResult<Assessment>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }

      const result = await assessmentsService.updateAssessment(userId, assessmentId, {
        ...input,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        const updated = result.data
        setAssessments((prev) => sortAssessments(prev.map((a) => (a.id === updated.id ? updated : a))))
      }
      return result
    },
    [userId, activeSemesterId],
  )

  const deleteAssessment = useCallback(
    async (assessmentId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await assessmentsService.deleteAssessment(userId, assessmentId)
      if (!result.error) {
        setAssessments((prev) => prev.filter((a) => a.id !== assessmentId))
      }
      return result
    },
    [userId],
  )

  return {
    units,
    topics,
    revisions,
    assessments,
    loadingSyllabus,
    loadingSemesterExtras,
    sectionErrors,
    createUnit,
    updateUnit,
    deleteUnit,
    createTopic,
    updateTopic,
    updateTopicStatus,
    deleteTopic,
    createRevision,
    updateRevision,
    toggleRevisionCompleted,
    deleteRevision,
    createAssessment,
    updateAssessment,
    deleteAssessment,
  }
}
