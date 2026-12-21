import { useCallback, useEffect, useState } from 'react'
import { useAcademic } from '../contexts/AcademicContext'
import { useAuth } from '../contexts/AuthContext'
import * as calendarEventsService from '../services/calendarEvents'
import type { CalendarEvent, CalendarEventInput, ServiceResult } from '../types/academic'

function sortEvents(list: CalendarEvent[]): CalendarEvent[] {
  return [...list].sort((a, b) => {
    const byDate = a.event_date.localeCompare(b.event_date)
    if (byDate !== 0) return byDate
    return (a.start_time ?? '99:99').localeCompare(b.start_time ?? '99:99')
  })
}

export function useCalendarEvents() {
  const { user, isConfigured } = useAuth()
  const { activeSemester } = useAcademic()

  const userId = user?.id ?? null
  const activeSemesterId = activeSemester?.id ?? null

  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isConfigured || !userId || !activeSemesterId) {
      setEvents([])
      setLoading(false)
      setError(null)
      return
    }

    let cancelled = false
    setLoading(true)

    calendarEventsService.listCalendarEvents(userId, activeSemesterId).then((result) => {
      if (cancelled) return
      setLoading(false)
      if (result.error) {
        setError(result.error)
        return
      }
      setError(null)
      setEvents(sortEvents(result.data ?? []))
    })

    return () => {
      cancelled = true
    }
  }, [isConfigured, userId, activeSemesterId])

  const createEvent = useCallback(
    async (input: Omit<CalendarEventInput, 'semester_id'>): Promise<ServiceResult<CalendarEvent>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }

      const result = await calendarEventsService.createCalendarEvent(userId, {
        ...input,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        setEvents((prev) => sortEvents([...prev, result.data!]))
        setError(null)
      }
      return result
    },
    [userId, activeSemesterId],
  )

  const updateEvent = useCallback(
    async (
      eventId: string,
      input: Omit<CalendarEventInput, 'semester_id'>,
    ): Promise<ServiceResult<CalendarEvent>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      if (!activeSemesterId) return { data: null, error: 'Create or activate a semester first.' }

      const result = await calendarEventsService.updateCalendarEvent(userId, eventId, {
        ...input,
        semester_id: activeSemesterId,
      })
      if (!result.error && result.data) {
        const updated = result.data
        setEvents((prev) => sortEvents(prev.map((e) => (e.id === updated.id ? updated : e))))
      }
      return result
    },
    [userId, activeSemesterId],
  )

  const toggleEventCompleted = useCallback(
    async (eventId: string, isCompleted: boolean): Promise<ServiceResult<CalendarEvent>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await calendarEventsService.toggleCalendarEventCompleted(
        userId,
        eventId,
        isCompleted,
      )
      if (!result.error && result.data) {
        const updated = result.data
        setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)))
      }
      return result
    },
    [userId],
  )

  const deleteEvent = useCallback(
    async (eventId: string): Promise<ServiceResult<null>> => {
      if (!userId) return { data: null, error: 'You must be signed in.' }
      const result = await calendarEventsService.deleteCalendarEvent(userId, eventId)
      if (!result.error) {
        setEvents((prev) => prev.filter((e) => e.id !== eventId))
      }
      return result
    },
    [userId],
  )

  return {
    events,
    loading,
    error,
    createEvent,
    updateEvent,
    toggleEventCompleted,
    deleteEvent,
  }
}
