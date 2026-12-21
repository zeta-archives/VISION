import { supabase } from '../lib/supabase'
import { validateHttpUrl } from './syllabus'
import type {
  Assignment,
  AssignmentInput,
  AssignmentStatus,
  PriorityLevel,
  ServiceResult,
} from '../types/academic'

const ASSIGNMENT_COLUMNS =
  'id, user_id, semester_id, subject_id, title, description, due_at, priority, status, reference_url, created_at'

function formatDbError(code: string | undefined, message: string): string {
  return code ? `[${code}] ${message}` : message
}

/**
 * Converts a local '<input type="datetime-local">' string ('YYYY-MM-DDTHH:mm')
 * into a UTC ISO string using local Date components, rejecting invalid or
 * rolled-over calendar dates (e.g., 2027-02-30).
 */
export function localDateTimeInputToIso(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = match[6] ? Number(match[6]) : 0

  if (hour > 23 || minute > 59 || second > 59) return null

  const date = new Date(year, month - 1, day, hour, minute, second, 0)
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null
  }
  return date.toISOString()
}

/** Converts a UTC ISO string into zero-padded local 'YYYY-MM-DDTHH:mm'. */
export function isoToLocalDateTimeInput(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day}T${hour}:${minute}`
}

/** Returns tomorrow at 23:59 local time as 'YYYY-MM-DDTHH:mm'. */
export function getDefaultDueDateTimeLocal(): string {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(23, 59, 0, 0)
  return isoToLocalDateTimeInput(tomorrow.toISOString())
}

/** Formats a UTC ISO timestamp in the user's local timezone. */
export function formatLocalDateTimeDisplay(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString(undefined, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function mapAssignment(row: Record<string, unknown>): Assignment {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    semester_id: String(row.semester_id),
    subject_id: String(row.subject_id),
    title: String(row.title),
    description: row.description ? String(row.description) : null,
    due_at: String(row.due_at),
    priority: String(row.priority) as PriorityLevel,
    status: String(row.status) as AssignmentStatus,
    reference_url: row.reference_url ? String(row.reference_url) : null,
    created_at: String(row.created_at),
  }
}

export async function listAssignments(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<Assignment[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('assignments')
    .select(ASSIGNMENT_COLUMNS)
    .eq('user_id', userId)
    .eq('semester_id', semesterId)
    .order('due_at', { ascending: true })

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return {
    data: (data ?? []).map((row) => mapAssignment(row as Record<string, unknown>)),
    error: null,
  }
}

export async function createAssignment(
  userId: string,
  input: AssignmentInput,
): Promise<ServiceResult<Assignment>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (!input.subject_id) return { data: null, error: 'Select a subject for this assignment.' }
  if (!input.title.trim()) return { data: null, error: 'Enter an assignment title.' }

  const dueDate = new Date(input.due_at)
  if (Number.isNaN(dueDate.getTime())) {
    return { data: null, error: 'Enter a valid due date and time.' }
  }

  const urlCheck = validateHttpUrl(input.reference_url)
  if (urlCheck.error) return { data: null, error: urlCheck.error }

  const { data, error } = await supabase
    .from('assignments')
    .insert({
      user_id: userId,
      semester_id: input.semester_id,
      subject_id: input.subject_id,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      due_at: dueDate.toISOString(),
      priority: input.priority,
      status: input.status,
      reference_url: urlCheck.url,
    })
    .select(ASSIGNMENT_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapAssignment(data as Record<string, unknown>), error: null }
}

export async function updateAssignment(
  userId: string,
  assignmentId: string,
  input: AssignmentInput,
): Promise<ServiceResult<Assignment>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (!input.subject_id) return { data: null, error: 'Select a subject for this assignment.' }
  if (!input.title.trim()) return { data: null, error: 'Enter an assignment title.' }

  const dueDate = new Date(input.due_at)
  if (Number.isNaN(dueDate.getTime())) {
    return { data: null, error: 'Enter a valid due date and time.' }
  }

  const urlCheck = validateHttpUrl(input.reference_url)
  if (urlCheck.error) return { data: null, error: urlCheck.error }

  const { data, error } = await supabase
    .from('assignments')
    .update({
      semester_id: input.semester_id,
      subject_id: input.subject_id,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      due_at: dueDate.toISOString(),
      priority: input.priority,
      status: input.status,
      reference_url: urlCheck.url,
    })
    .eq('id', assignmentId)
    .eq('user_id', userId)
    .select(ASSIGNMENT_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapAssignment(data as Record<string, unknown>), error: null }
}

export async function updateAssignmentStatus(
  userId: string,
  assignmentId: string,
  status: AssignmentStatus,
): Promise<ServiceResult<Assignment>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('assignments')
    .update({ status })
    .eq('id', assignmentId)
    .eq('user_id', userId)
    .select(ASSIGNMENT_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapAssignment(data as Record<string, unknown>), error: null }
}

export async function deleteAssignment(
  userId: string,
  assignmentId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('assignments')
    .delete()
    .eq('id', assignmentId)
    .eq('user_id', userId)

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: null, error: null }
}
