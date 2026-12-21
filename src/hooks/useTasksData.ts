import { useCallback, useEffect, useState } from 'react'
import { useAcademic } from '../contexts/AcademicContext'
import { useAuth } from '../contexts/AuthContext'
import * as assignmentsService from '../services/assignments'
import * as tasksService from '../services/tasks'
import type {
  Assignment,
  AssignmentInput,
  AssignmentStatus,
  ServiceResult,
  Task,
  TaskInput,
  TasksSectionErrors,
} from '../types/academic'

const EMPTY_ERRORS: TasksSectionErrors = {
  assignments: null,
  tasks: null,
}

export function useTasksData() {
  const { user, isConfigured } = useAuth()
  const { activeSemester, subjects } = useAcademic()

  const userId = user?.id ?? null
  const activeSemesterId = activeSemester?.id ?? null

  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(false)
  const [sectionErrors, setSectionErrors] = useState<TasksSectionErrors>(EMPTY_ERRORS)

  useEffect(() => {
    if (!isConfigured || !userId || !activeSemesterId) {
      setAssignments([])
      setTasks([])
      setLoading(false)
      setSectionErrors(EMPTY_ERRORS)
      return
    }

    let cancelled = false
    setLoading(true)

    Promise.all([
      assignmentsService.listAssignments(userId, activeSemesterId),
      tasksService.listTasks(userId, activeSemesterId),
    ]).then(([assignmentsRes, tasksRes]) => {
      if (cancelled) return
      setLoading(false)

      // Independent error handling so one failing table never wipes the other.
      setSectionErrors({
        assignments: assignmentsRes.error,
        tasks: tasksRes.error,
      })
      if (!assignmentsRes.error) setAssignments(assignmentsRes.data ?? [])
      if (!tasksRes.error) setTasks(tasksRes.data ?? [])
    })

    return () => {
      cancelled = true
    }
  }, [isConfigured, userId, activeSemesterId])

  const assertSubjectInActiveSemester = useCallback(
    (subjectId: string | null): string | null => {
      if (subjectId === null) return null
      const exists = subjects.some((s) => s.id === subjectId && s.semester_id === activeSemesterId)
      return exists ? null : 'Selected subject does not belong to the active semester.'
    },
    [subjects, activeSemesterId],
  )

  // --- Assignments ---
  const createAssignment = useCallback(
    async (input: Omit<AssignmentInput, 'semester_id'>): Promise<ServiceResult<Assignment>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }
      const fkErr = assertSubjectInActiveSemester(input.subject_id)
      if (fkErr) return { data: null, error: fkErr }

      const result = await assignmentsService.createAssignment(userId, {
        ...input,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        setAssignments((prev) => [...prev, result.data!])
        setSectionErrors((prev) => ({ ...prev, assignments: null }))
      }
      return result
    },
    [userId, activeSemesterId, assertSubjectInActiveSemester],
  )

  const updateAssignment = useCallback(
    async (
      assignmentId: string,
      input: Omit<AssignmentInput, 'semester_id'>,
    ): Promise<ServiceResult<Assignment>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }
      const fkErr = assertSubjectInActiveSemester(input.subject_id)
      if (fkErr) return { data: null, error: fkErr }

      const result = await assignmentsService.updateAssignment(userId, assignmentId, {
        ...input,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        const updated = result.data
        setAssignments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
      }
      return result
    },
    [userId, activeSemesterId, assertSubjectInActiveSemester],
  )

  const updateAssignmentStatus = useCallback(
    async (assignmentId: string, status: AssignmentStatus): Promise<ServiceResult<Assignment>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await assignmentsService.updateAssignmentStatus(userId, assignmentId, status)
      if (!result.error && result.data) {
        const updated = result.data
        setAssignments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
      }
      return result
    },
    [userId],
  )

  const deleteAssignment = useCallback(
    async (assignmentId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await assignmentsService.deleteAssignment(userId, assignmentId)
      if (!result.error) {
        setAssignments((prev) => prev.filter((a) => a.id !== assignmentId))
      }
      return result
    },
    [userId],
  )

  // --- Tasks ---
  const createTask = useCallback(
    async (input: Omit<TaskInput, 'semester_id'>): Promise<ServiceResult<Task>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }
      const cleanSubjectId = input.subject_id?.trim() || null
      const fkErr = assertSubjectInActiveSemester(cleanSubjectId)
      if (fkErr) return { data: null, error: fkErr }

      const result = await tasksService.createTask(userId, {
        ...input,
        subject_id: cleanSubjectId,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        setTasks((prev) => [...prev, result.data!])
        setSectionErrors((prev) => ({ ...prev, tasks: null }))
      }
      return result
    },
    [userId, activeSemesterId, assertSubjectInActiveSemester],
  )

  const updateTask = useCallback(
    async (
      taskId: string,
      input: Omit<TaskInput, 'semester_id'>,
    ): Promise<ServiceResult<Task>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }
      const cleanSubjectId = input.subject_id?.trim() || null
      const fkErr = assertSubjectInActiveSemester(cleanSubjectId)
      if (fkErr) return { data: null, error: fkErr }

      const result = await tasksService.updateTask(userId, taskId, {
        ...input,
        subject_id: cleanSubjectId,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        const updated = result.data
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
      }
      return result
    },
    [userId, activeSemesterId, assertSubjectInActiveSemester],
  )

  const toggleTaskCompleted = useCallback(
    async (taskId: string, isCompleted: boolean): Promise<ServiceResult<Task>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await tasksService.toggleTaskCompleted(userId, taskId, isCompleted)
      if (!result.error && result.data) {
        const updated = result.data
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
      }
      return result
    },
    [userId],
  )

  const deleteTask = useCallback(
    async (taskId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await tasksService.deleteTask(userId, taskId)
      if (!result.error) {
        setTasks((prev) => prev.filter((t) => t.id !== taskId))
      }
      return result
    },
    [userId],
  )

  return {
    assignments,
    tasks,
    loading,
    sectionErrors,
    createAssignment,
    updateAssignment,
    updateAssignmentStatus,
    deleteAssignment,
    createTask,
    updateTask,
    toggleTaskCompleted,
    deleteTask,
  }
}
