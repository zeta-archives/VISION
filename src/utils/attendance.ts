import type {
  AttendanceHealth,
  Lecture,
  Subject,
  SubjectAttendanceStats,
} from '../types/academic'

const SCALE = 10000 // 100.00% in integer basis points (avoids floating-point drift)

function toTargetBasisPoints(targetPct: number): number {
  const num = Number(targetPct)
  if (!Number.isFinite(num)) return 7500
  const clamped = Math.max(0, Math.min(100, num))
  return Math.round(clamped * 100)
}

export function getAttendancePercentage(attended: number, held: number): number {
  if (held <= 0) return 0
  return Number(((attended / held) * 100).toFixed(1))
}

export function getAttendanceHealth(
  attended: number,
  held: number,
  targetPct = 75,
): AttendanceHealth {
  if (held <= 0) return 'safe'
  const targetBp = toTargetBasisPoints(targetPct)
  if (targetBp === 0) return 'safe'
  if (attended * SCALE < targetBp * held) return 'below'

  // Within 5 percentage points above target is marked "at_risk"
  const warnBp = Math.min(SCALE, targetBp + 500)
  if (targetBp < SCALE && attended * SCALE < warnBp * held) return 'at_risk'
  return 'safe'
}

/**
 * Exact integer-scaled maximum additional lectures that can be missed while
 * remaining at or above targetPct. Returns 0 when below target or when 100% is required.
 */
export function getSafeBunkCount(
  attended: number,
  held: number,
  targetPct = 75,
  pending = 0,
): number {
  const targetBp = toTargetBasisPoints(targetPct)
  if (targetBp === 0) return Math.max(0, pending)
  if (held <= 0) return 0
  if (targetBp >= SCALE) return 0
  if (attended * SCALE < targetBp * held) return 0

  return Math.max(0, Math.floor((attended * SCALE - targetBp * held) / targetBp))
}

/**
 * Exact integer-scaled minimum consecutive lectures that must be attended to
 * reach targetPct. Returns 0 if already meeting target, or null if mathematically
 * impossible (targetPct === 100 with at least one absence).
 */
export function getRecoveryCount(
  attended: number,
  held: number,
  targetPct = 75,
): number | null {
  const targetBp = toTargetBasisPoints(targetPct)
  if (held <= 0 || targetBp === 0) return 0
  if (attended * SCALE >= targetBp * held) return 0
  if (targetBp >= SCALE) return null

  const numerator = targetBp * held - attended * SCALE
  const denominator = SCALE - targetBp
  return Math.max(0, Math.ceil(numerator / denominator))
}

export function canReachAttendanceTarget(
  attended: number,
  held: number,
  pending: number,
  targetPct = 75,
): boolean {
  const targetBp = toTargetBasisPoints(targetPct)
  if (targetBp === 0) return true
  const safePending = Math.max(0, pending)
  const finalAttended = attended + safePending
  const finalHeld = held + safePending
  if (finalHeld <= 0) return true
  return finalAttended * SCALE >= targetBp * finalHeld
}

export function getProjectedEndPercentage(
  attended: number,
  held: number,
  pending: number,
): number {
  const safePending = Math.max(0, pending)
  const totalHeld = held + safePending
  if (totalHeld <= 0) return 0
  return Number((((attended + safePending) / totalHeld) * 100).toFixed(1))
}

/**
 * Computes full attendance metrics from raw lecture rows.
 * Only 'present' and 'absent' count as held lectures; 'pending' and 'cancelled'
 * are excluded from the current denominator.
 */
export function calculateAttendanceStats(
  lectures: Pick<Lecture, 'status'>[],
  targetPct = 75,
): SubjectAttendanceStats {
  let attended = 0
  let absent = 0
  let cancelled = 0
  let pending = 0

  for (const lecture of lectures) {
    if (lecture.status === 'present') attended += 1
    else if (lecture.status === 'absent') absent += 1
    else if (lecture.status === 'cancelled') cancelled += 1
    else pending += 1
  }

  const held = attended + absent
  const safeTarget = Number.isFinite(Number(targetPct))
    ? Math.max(0, Math.min(100, Number(targetPct)))
    : 75

  return {
    attended,
    absent,
    held,
    cancelled,
    pending,
    currentPct: getAttendancePercentage(attended, held),
    targetPct: safeTarget,
    health: getAttendanceHealth(attended, held, safeTarget),
    safeBunks: getSafeBunkCount(attended, held, safeTarget, pending),
    recoveryCount: getRecoveryCount(attended, held, safeTarget),
    projectedEndPct: getProjectedEndPercentage(attended, held, pending),
    canReachTarget: canReachAttendanceTarget(attended, held, pending, safeTarget),
  }
}

export function calculateSubjectAttendance(
  subject: Pick<Subject, 'id' | 'min_attendance_pct'>,
  allLectures: Pick<Lecture, 'subject_id' | 'status'>[],
  fallbackTarget = 75,
): SubjectAttendanceStats {
  const subjectLectures = allLectures.filter((l) => l.subject_id === subject.id)
  const rawTarget = Number(subject.min_attendance_pct)
  const target = Number.isFinite(rawTarget) ? rawTarget : Number(fallbackTarget)
  return calculateAttendanceStats(subjectLectures, target)
}
