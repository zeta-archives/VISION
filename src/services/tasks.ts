import { supabase } from '../lib/supabase'
import type { PriorityLevel, ServiceResult, Task, TaskInput } from '../types/academic'

const TASK_COLUMNS =
  'id, user_id, semester_id, subject_id, title, details, due_date, priority, is_completed, created_at'

function formatDbError(code: string | undefined, message: string): string {
  return code ? `[${code}] ${message}` : message
}

function mapTask(row: Record<string, unknown>): Task {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    semester_id: String(row.semester_id),
    subject_id: row.subject_id ? String(row.subject_id) : null,
    title: String(row.title),
    details: row.details ? String(row.details) : null,
    due_date: row.due_date ? String(row.due_date) : null,
    priority: String(row.priority) as PriorityLevel,
    is_completed: Boolean(row.is_completed),
    created_at: String(row.created_at),
  }
}

export async function listTasks(
  userId: string,
  semesterId: string,
): Promise<ServiceResult<Task[]>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('tasks')
    .select(TASK_COLUMNS)
    .eq('user_id', userId)
    .eq('semester_id', semesterId)
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return {
    data: (data ?? []).map((row) => mapTask(row as Record<string, unknown>)),
    error: null,
  }
}

export async function createTask(
  userId: string,
  input: TaskInput,
): Promise<ServiceResult<Task>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (!input.title.trim()) return { data: null, error: 'Enter a task title.' }

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      semester_id: input.semester_id,
      subject_id: input.subject_id?.trim() || null,
      title: input.title.trim(),
      details: input.details?.trim() || null,
      due_date: input.due_date?.trim() || null,
      priority: input.priority,
      is_completed: Boolean(input.is_completed),
    })
    .select(TASK_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapTask(data as Record<string, unknown>), error: null }
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: TaskInput,
): Promise<ServiceResult<Task>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }
  if (!input.title.trim()) return { data: null, error: 'Enter a task title.' }

  const { data, error } = await supabase
    .from('tasks')
    .update({
      semester_id: input.semester_id,
      subject_id: input.subject_id?.trim() || null,
      title: input.title.trim(),
      details: input.details?.trim() || null,
      due_date: input.due_date?.trim() || null,
      priority: input.priority,
      is_completed: Boolean(input.is_completed),
    })
    .eq('id', taskId)
    .eq('user_id', userId)
    .select(TASK_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapTask(data as Record<string, unknown>), error: null }
}

export async function toggleTaskCompleted(
  userId: string,
  taskId: string,
  isCompleted: boolean,
): Promise<ServiceResult<Task>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { data, error } = await supabase
    .from('tasks')
    .update({ is_completed: isCompleted })
    .eq('id', taskId)
    .eq('user_id', userId)
    .select(TASK_COLUMNS)
    .single()

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: mapTask(data as Record<string, unknown>), error: null }
}

export async function deleteTask(
  userId: string,
  taskId: string,
): Promise<ServiceResult<null>> {
  if (!supabase) return { data: null, error: 'Supabase is not configured.' }

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)
    .eq('user_id', userId)

  if (error) return { data: null, error: formatDbError(error.code, error.message) }
  return { data: null, error: null }
}
