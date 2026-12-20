import type {
  AssessmentRecord,
  AttendanceHealth,
  AttendanceTrendPoint,
  CalendarEventItem,
  HeatmapDay,
  HolidayItem,
  LectureRecord,
  MockUser,
  RevisionItem,
  SemesterInfo,
  SubjectSummary,
  SyllabusUnit,
  TaskItem,
  TimetableSlot,
} from '../types/vision'

export const MOCK_USER: MockUser = {
  name: 'Aarav Mehta',
  initials: 'AM',
  email: 'aarav.mehta@campus.edu',
  program: 'B.Tech CSE · Year 2',
}

export const MOCK_SEMESTER: SemesterInfo = {
  id: 'sem-2-2027',
  name: 'Semester 2 (Spring 2027)',
  shortLabel: 'Semester 2 · Week 6',
  currentWeek: 6,
  totalWeeks: 16,
  startDate: '2026-11-12',
  endDate: '2027-03-04',
  daysRemaining: 74,
  midSemStart: '2027-01-11',
  endSemStart: '2027-02-22',
  defaultAttendanceTarget: 75,
  workingDays: [1, 2, 3, 4, 5],
}

export const TODAY_ISO = '2026-12-21'
export const TODAY_DISPLAY = 'Monday, 21 December 2026'

export const MOCK_SUBJECTS: SubjectSummary[] = [
  {
    id: 'cs201',
    code: 'CS201',
    name: 'Data Structures & Algorithms',
    credits: 4,
    minAttendancePct: 75,
    color: '#6EE755',
    faculty: 'Dr. Kavita Rao',
    room: 'LH-204',
    attended: 16,
    held: 18,
    cancelled: 1,
    remainingPlanned: 26,
    syllabusPct: 68,
  },
  {
    id: 'cs202',
    code: 'CS202',
    name: 'Operating Systems',
    credits: 4,
    minAttendancePct: 75,
    color: '#4CE0F5',
    faculty: 'Prof. Rohan Kulkarni',
    room: 'LH-110',
    attended: 11,
    held: 14,
    cancelled: 0,
    remainingPlanned: 24,
    syllabusPct: 54,
  },
  {
    id: 'ma204',
    code: 'MA204',
    name: 'Discrete Mathematics',
    credits: 3,
    minAttendancePct: 75,
    color: '#F7C948',
    faculty: 'Dr. Nisha Iyer',
    room: 'AB-302',
    attended: 8,
    held: 11,
    cancelled: 2,
    remainingPlanned: 19,
    syllabusPct: 48,
  },
  {
    id: 'cs205',
    code: 'CS205',
    name: 'Database Management Systems',
    credits: 4,
    minAttendancePct: 80,
    color: '#FF7B72',
    faculty: 'Dr. Sameer Joshi',
    room: 'Lab-3',
    attended: 10,
    held: 13,
    cancelled: 1,
    remainingPlanned: 22,
    syllabusPct: 62,
  },
  {
    id: 'ec203',
    code: 'EC203',
    name: 'Digital Logic Design',
    credits: 3,
    minAttendancePct: 75,
    color: '#A7F3A0',
    faculty: 'Prof. Meera Nair',
    room: 'LH-108',
    attended: 12,
    held: 14,
    cancelled: 0,
    remainingPlanned: 20,
    syllabusPct: 71,
  },
]

export const MOCK_TODAY_LECTURES: LectureRecord[] = [
  {
    id: 'lec-t-1',
    subjectId: 'cs201',
    date: TODAY_ISO,
    displayDate: 'Mon, 21 Dec',
    startTime: '09:00',
    endTime: '10:00',
    room: 'LH-204',
    status: 'present',
  },
  {
    id: 'lec-t-2',
    subjectId: 'ma204',
    date: TODAY_ISO,
    displayDate: 'Mon, 21 Dec',
    startTime: '10:15',
    endTime: '11:15',
    room: 'AB-302',
    status: 'pending',
  },
  {
    id: 'lec-t-3',
    subjectId: 'cs202',
    date: TODAY_ISO,
    displayDate: 'Mon, 21 Dec',
    startTime: '12:00',
    endTime: '13:00',
    room: 'LH-110',
    status: 'pending',
  },
  {
    id: 'lec-t-4',
    subjectId: 'cs205',
    date: TODAY_ISO,
    displayDate: 'Mon, 21 Dec',
    startTime: '14:30',
    endTime: '16:00',
    room: 'Lab-3',
    status: 'pending',
  },
]

export const MOCK_LECTURE_HISTORY: LectureRecord[] = [
  ...MOCK_TODAY_LECTURES,
  {
    id: 'lec-h-1',
    subjectId: 'cs205',
    date: '2026-12-18',
    displayDate: 'Fri, 18 Dec',
    startTime: '09:00',
    endTime: '10:00',
    room: 'Lab-3',
    status: 'absent',
    notes: 'Missed — medical appointment',
  },
  {
    id: 'lec-h-2',
    subjectId: 'ec203',
    date: '2026-12-18',
    displayDate: 'Fri, 18 Dec',
    startTime: '11:00',
    endTime: '12:00',
    room: 'LH-108',
    status: 'present',
  },
  {
    id: 'lec-h-3',
    subjectId: 'cs201',
    date: '2026-12-18',
    displayDate: 'Fri, 18 Dec',
    startTime: '14:00',
    endTime: '15:00',
    room: 'LH-204',
    status: 'present',
    isExtra: true,
    notes: 'Extra problem-solving session on heaps',
  },
  {
    id: 'lec-h-4',
    subjectId: 'ma204',
    date: '2026-12-17',
    displayDate: 'Thu, 17 Dec',
    startTime: '10:15',
    endTime: '11:15',
    room: 'AB-302',
    status: 'cancelled',
    notes: 'Faculty away for conference',
  },
  {
    id: 'lec-h-5',
    subjectId: 'cs202',
    date: '2026-12-17',
    displayDate: 'Thu, 17 Dec',
    startTime: '12:00',
    endTime: '13:00',
    room: 'LH-110',
    status: 'present',
  },
  {
    id: 'lec-h-6',
    subjectId: 'cs201',
    date: '2026-12-16',
    displayDate: 'Wed, 16 Dec',
    startTime: '09:00',
    endTime: '10:00',
    room: 'LH-204',
    status: 'present',
  },
  {
    id: 'lec-h-7',
    subjectId: 'ma204',
    date: '2026-12-16',
    displayDate: 'Wed, 16 Dec',
    startTime: '11:00',
    endTime: '12:00',
    room: 'AB-302',
    status: 'absent',
  },
]

export const MOCK_TIMETABLE: TimetableSlot[] = [
  { id: 'tt-1', subjectId: 'cs201', dayOfWeek: 1, startTime: '09:00', endTime: '10:00', room: 'LH-204' },
  { id: 'tt-2', subjectId: 'ma204', dayOfWeek: 1, startTime: '10:15', endTime: '11:15', room: 'AB-302' },
  { id: 'tt-3', subjectId: 'cs202', dayOfWeek: 1, startTime: '12:00', endTime: '13:00', room: 'LH-110' },
  { id: 'tt-4', subjectId: 'cs205', dayOfWeek: 1, startTime: '14:30', endTime: '16:00', room: 'Lab-3' },
  { id: 'tt-5', subjectId: 'ec203', dayOfWeek: 2, startTime: '09:00', endTime: '10:00', room: 'LH-108' },
  { id: 'tt-6', subjectId: 'cs201', dayOfWeek: 2, startTime: '11:00', endTime: '12:00', room: 'LH-204' },
  { id: 'tt-7', subjectId: 'cs202', dayOfWeek: 3, startTime: '10:15', endTime: '11:15', room: 'LH-110' },
  { id: 'tt-8', subjectId: 'ma204', dayOfWeek: 3, startTime: '12:00', endTime: '13:00', room: 'AB-302' },
  { id: 'tt-9', subjectId: 'cs205', dayOfWeek: 4, startTime: '09:00', endTime: '10:30', room: 'Lab-3' },
  { id: 'tt-10', subjectId: 'ec203', dayOfWeek: 4, startTime: '14:00', endTime: '15:00', room: 'LH-108' },
  { id: 'tt-11', subjectId: 'cs201', dayOfWeek: 5, startTime: '09:00', endTime: '10:00', room: 'LH-204' },
  { id: 'tt-12', subjectId: 'ec203', dayOfWeek: 5, startTime: '11:00', endTime: '12:00', room: 'LH-108' },
]

export const MOCK_HOLIDAYS: HolidayItem[] = [
  { id: 'hol-1', date: '2026-12-25', displayDate: 'Fri, 25 Dec 2026', title: 'Christmas Day', type: 'public' },
  { id: 'hol-2', date: '2027-01-01', displayDate: 'Fri, 01 Jan 2027', title: 'New Year Break', type: 'college' },
  { id: 'hol-3', date: '2027-01-26', displayDate: 'Tue, 26 Jan 2027', title: 'Republic Day', type: 'public' },
  { id: 'hol-4', date: '2027-02-05', displayDate: 'Fri, 05 Feb 2027', title: 'Tech Fest Non-Teaching Day', type: 'college' },
]

export const MOCK_SYLLABUS_UNITS: SyllabusUnit[] = [
  {
    id: 'u-cs201-1',
    subjectId: 'cs201',
    title: 'Unit 1 · Linear Structures & Complexity',
    topics: [
      { id: 't-1', title: 'Asymptotic notation & recurrences', status: 'completed' },
      { id: 't-2', title: 'Linked lists, stacks, and queues', status: 'completed' },
      { id: 't-3', title: 'Amortized analysis basics', status: 'needs_revision' },
    ],
  },
  {
    id: 'u-cs201-2',
    subjectId: 'cs201',
    title: 'Unit 2 · Trees & Priority Queues',
    topics: [
      { id: 't-4', title: 'Binary search trees & traversals', status: 'completed' },
      { id: 't-5', title: 'AVL rotations & balancing', status: 'in_progress' },
      { id: 't-6', title: 'Binary heaps & heapsort', status: 'not_started' },
    ],
  },
  {
    id: 'u-cs202-1',
    subjectId: 'cs202',
    title: 'Unit 1 · Processes & CPU Scheduling',
    topics: [
      { id: 't-7', title: 'Process lifecycle & PCB', status: 'completed' },
      { id: 't-8', title: 'SJF, RR, and multilevel scheduling', status: 'needs_revision' },
      { id: 't-9', title: 'POSIX threads & context switch', status: 'in_progress' },
    ],
  },
  {
    id: 'u-ma204-1',
    subjectId: 'ma204',
    title: 'Unit 1 · Logic & Proof Techniques',
    topics: [
      { id: 't-10', title: 'Propositional equivalences', status: 'completed' },
      { id: 't-11', title: 'Predicate logic & quantifiers', status: 'in_progress' },
      { id: 't-12', title: 'Strong mathematical induction', status: 'not_started' },
    ],
  },
  {
    id: 'u-cs205-1',
    subjectId: 'cs205',
    title: 'Unit 1 · Relational Model & SQL',
    topics: [
      { id: 't-13', title: 'ER diagrams to relational schemas', status: 'completed' },
      { id: 't-14', title: 'Joins, subqueries, and views', status: 'completed' },
      { id: 't-15', title: 'Normalization (1NF to BCNF)', status: 'in_progress' },
    ],
  },
  {
    id: 'u-ec203-1',
    subjectId: 'ec203',
    title: 'Unit 1 · Boolean Algebra & Gates',
    topics: [
      { id: 't-16', title: 'K-map minimization (3 & 4 variable)', status: 'completed' },
      { id: 't-17', title: 'MUX, DEMUX, and decoders', status: 'completed' },
      { id: 't-18', title: 'Quine-McCluskey method', status: 'needs_revision' },
    ],
  },
]

export const MOCK_REVISIONS: RevisionItem[] = [
  {
    id: 'rev-1',
    subjectId: 'cs201',
    topicTitle: 'Amortized analysis basics',
    scheduledDate: '2026-12-21',
    displayDate: 'Today',
    scheduledTime: '18:30',
    isCompleted: false,
  },
  {
    id: 'rev-2',
    subjectId: 'cs202',
    topicTitle: 'SJF, RR & multilevel queues',
    scheduledDate: '2026-12-22',
    displayDate: 'Tue, 22 Dec',
    scheduledTime: '19:00',
    isCompleted: false,
  },
  {
    id: 'rev-3',
    subjectId: 'ec203',
    topicTitle: 'Quine-McCluskey minimization',
    scheduledDate: '2026-12-23',
    displayDate: 'Wed, 23 Dec',
    scheduledTime: '17:30',
    isCompleted: false,
  },
  {
    id: 'rev-4',
    subjectId: 'ma204',
    topicTitle: 'Predicate logic rules',
    scheduledDate: '2026-12-24',
    displayDate: 'Thu, 24 Dec',
    scheduledTime: '18:00',
    isCompleted: false,
  },
]

export const MOCK_TASKS: TaskItem[] = [
  {
    id: 'task-1',
    kind: 'assignment',
    subjectId: 'cs205',
    title: 'ER Schema & BCNF Lab Sheet 3',
    details: 'Normalize the campus library schema and submit SQL DDL scripts.',
    dueDate: '2026-12-22',
    dueTime: '23:59',
    displayDue: 'Tomorrow · 23:59',
    priority: 'high',
    status: 'in_progress',
    isOverdue: false,
    isCompleted: false,
  },
  {
    id: 'task-2',
    kind: 'assignment',
    subjectId: 'cs201',
    title: 'AVL Tree Implementation',
    details: 'Submit balanced insertion/deletion benchmarks with test cases.',
    dueDate: '2026-12-24',
    dueTime: '18:00',
    displayDue: '24 Dec · 18:00',
    priority: 'high',
    status: 'not_started',
    isOverdue: false,
    isCompleted: false,
  },
  {
    id: 'task-3',
    kind: 'assignment',
    subjectId: 'ma204',
    title: 'Induction Problem Set 4',
    details: 'Questions 1–8 from chapter 5 notes.',
    dueDate: '2026-12-19',
    dueTime: '17:00',
    displayDue: '19 Dec · 17:00',
    priority: 'medium',
    status: 'in_progress',
    isOverdue: true,
    isCompleted: false,
  },
  {
    id: 'task-4',
    kind: 'task',
    subjectId: null,
    title: 'Download mid-sem hall ticket draft',
    details: 'Check exam room allocations once published by the academic cell.',
    dueDate: '2026-12-29',
    displayDue: '29 Dec',
    priority: 'low',
    status: 'not_started',
    isOverdue: false,
    isCompleted: false,
  },
  {
    id: 'task-5',
    kind: 'assignment',
    subjectId: 'ec203',
    title: 'K-Map Simplification Worksheet',
    details: 'Submitted on portal before deadline.',
    dueDate: '2026-12-15',
    dueTime: '23:59',
    displayDue: '15 Dec · 23:59',
    priority: 'medium',
    status: 'submitted',
    isOverdue: false,
    isCompleted: true,
  },
  {
    id: 'task-6',
    kind: 'task',
    subjectId: 'cs202',
    title: 'Read Chapter 5 scheduling notes',
    details: 'Completed annotated summary.',
    dueDate: '2026-12-14',
    displayDue: '14 Dec',
    priority: 'low',
    status: 'completed',
    isOverdue: false,
    isCompleted: true,
  },
]

export const MOCK_ASSESSMENTS: AssessmentRecord[] = [
  {
    id: 'as-1',
    subjectId: 'cs201',
    title: 'Quiz 1 — Asymptotics & Lists',
    category: 'quiz',
    maxMarks: 20,
    obtainedMarks: 18,
    weightage: 10,
    assessmentDate: '2026-11-28',
  },
  {
    id: 'as-2',
    subjectId: 'cs202',
    title: 'Quiz 1 — Process Management',
    category: 'quiz',
    maxMarks: 20,
    obtainedMarks: 16,
    weightage: 10,
    assessmentDate: '2026-12-03',
  },
  {
    id: 'as-3',
    subjectId: 'ma204',
    title: 'Assignment 1 — Logic Proofs',
    category: 'assignment',
    maxMarks: 15,
    obtainedMarks: 12,
    weightage: 10,
    assessmentDate: '2026-12-08',
  },
  {
    id: 'as-4',
    subjectId: 'cs205',
    title: 'Practical 1 — SQL Joins Lab',
    category: 'practical',
    maxMarks: 25,
    obtainedMarks: 22,
    weightage: 15,
    assessmentDate: '2026-12-12',
  },
  {
    id: 'as-5',
    subjectId: 'ec203',
    title: 'Quiz 1 — Boolean Minimization',
    category: 'quiz',
    maxMarks: 20,
    obtainedMarks: 19,
    weightage: 10,
    assessmentDate: '2026-12-15',
  },
]

export const MOCK_CALENDAR_EVENTS: CalendarEventItem[] = [
  {
    id: 'ev-1',
    title: 'CS201 — Data Structures',
    date: '2026-12-21',
    startTime: '09:00',
    endTime: '10:00',
    category: 'lecture',
    subjectId: 'cs201',
    description: 'Balanced BSTs and AVL rotations.',
    location: 'LH-204',
  },
  {
    id: 'ev-2',
    title: 'Amortized Analysis Revision',
    date: '2026-12-21',
    startTime: '18:30',
    endTime: '19:15',
    category: 'revision',
    subjectId: 'cs201',
    description: 'Review aggregate & potential methods.',
  },
  {
    id: 'ev-3',
    title: 'ER Schema & BCNF Lab Due',
    date: '2026-12-22',
    startTime: '23:59',
    category: 'assignment',
    subjectId: 'cs205',
    description: 'Submit SQL DDL script and normalization proof.',
  },
  {
    id: 'ev-4',
    title: 'SJF & RR Revision',
    date: '2026-12-22',
    startTime: '19:00',
    endTime: '19:45',
    category: 'revision',
    subjectId: 'cs202',
    description: 'Work through Gantt chart problems.',
  },
  {
    id: 'ev-5',
    title: 'Department Seminar: Distributed Systems',
    date: '2026-12-23',
    startTime: '15:30',
    endTime: '16:30',
    category: 'event',
    description: 'Guest lecture by alumnus in Main Auditorium.',
    location: 'Auditorium B',
  },
  {
    id: 'ev-6',
    title: 'AVL Tree Implementation Due',
    date: '2026-12-24',
    startTime: '18:00',
    category: 'assignment',
    subjectId: 'cs201',
    description: 'Upload repo link & benchmark summary.',
  },
  {
    id: 'ev-7',
    title: 'Christmas Day',
    date: '2026-12-25',
    category: 'holiday',
    description: 'Public holiday — regular classes suspended.',
  },
  {
    id: 'ev-8',
    title: 'CS202 Quiz 2 — Synchronization',
    date: '2026-12-29',
    startTime: '11:00',
    endTime: '11:40',
    category: 'exam',
    subjectId: 'cs202',
    description: 'Covers mutexes, semaphores, and classical problems.',
    location: 'LH-110',
  },
  {
    id: 'ev-9',
    title: 'Mid-Semester Examinations Begin',
    date: '2027-01-11',
    startTime: '09:30',
    category: 'exam',
    description: 'CS201 paper first. Detailed timetable posted on portal.',
    location: 'Exam Block A',
  },
]

export const MOCK_ATTENDANCE_TRENDS: AttendanceTrendPoint[] = [
  { label: 'W1', overallPct: 92 },
  { label: 'W2', overallPct: 88 },
  { label: 'W3', overallPct: 85 },
  { label: 'W4', overallPct: 82 },
  { label: 'W5', overallPct: 80.6 },
  { label: 'W6', overallPct: 81.4 },
]

export const MOCK_HEATMAP_DAYS: HeatmapDay[] = [
  { date: '2026-11-23', label: 'Mon', level: 4, statusSummary: '4/4 attended' },
  { date: '2026-11-24', label: 'Tue', level: 3, statusSummary: '2/2 attended' },
  { date: '2026-11-25', label: 'Wed', level: 4, statusSummary: '3/3 attended' },
  { date: '2026-11-26', label: 'Thu', level: 2, statusSummary: '1/2 attended' },
  { date: '2026-11-27', label: 'Fri', level: 4, statusSummary: '3/3 attended' },
  { date: '2026-11-30', label: 'Mon', level: 4, statusSummary: '4/4 attended' },
  { date: '2026-12-01', label: 'Tue', level: 3, statusSummary: '2/2 attended' },
  { date: '2026-12-02', label: 'Wed', level: 2, statusSummary: '1/2 attended' },
  { date: '2026-12-03', label: 'Thu', level: 4, statusSummary: '2/2 attended' },
  { date: '2026-12-04', label: 'Fri', level: 3, statusSummary: '2/3 attended' },
  { date: '2026-12-07', label: 'Mon', level: 3, statusSummary: '3/4 attended' },
  { date: '2026-12-08', label: 'Tue', level: 4, statusSummary: '2/2 attended' },
  { date: '2026-12-09', label: 'Wed', level: 1, statusSummary: '0/2 attended' },
  { date: '2026-12-10', label: 'Thu', level: 4, statusSummary: '2/2 attended' },
  { date: '2026-12-11', label: 'Fri', level: 4, statusSummary: '3/3 attended' },
  { date: '2026-12-14', label: 'Mon', level: 4, statusSummary: '4/4 attended' },
  { date: '2026-12-15', label: 'Tue', level: 3, statusSummary: '2/2 attended' },
  { date: '2026-12-16', label: 'Wed', level: 2, statusSummary: '1/2 attended' },
  { date: '2026-12-17', label: 'Thu', level: 0, statusSummary: '1 present · 1 cancelled' },
  { date: '2026-12-18', label: 'Fri', level: 3, statusSummary: '2/3 attended' },
  { date: '2026-12-21', label: 'Mon', level: 2, statusSummary: '1 marked · 3 pending' },
]

export function getSubjectById(id: string | null): SubjectSummary | undefined {
  if (!id) return undefined
  return MOCK_SUBJECTS.find((subject) => subject.id === id)
}

export function getAttendancePct(attended: number, held: number): number {
  if (held <= 0) return 0
  return Number(((attended / held) * 100).toFixed(1))
}

export function getAttendanceHealth(pct: number, target: number): AttendanceHealth {
  if (pct < target) return 'below'
  if (pct < target + 5) return 'at_risk'
  return 'safe'
}

export function getSafeBunkCount(attended: number, held: number, targetPct: number): number {
  const r = targetPct / 100
  if (held <= 0 || r <= 0 || r >= 1) return 0
  const maxMisses = Math.floor(attended / r - held)
  return Math.max(0, maxMisses)
}

export function getRecoveryCount(attended: number, held: number, targetPct: number): number {
  const r = targetPct / 100
  if (held <= 0 || r <= 0 || r >= 1) return 0
  if (attended / held >= r) return 0
  return Math.max(0, Math.ceil((r * held - attended) / (1 - r)))
}

export function getProjectedEndPct(
  attended: number,
  held: number,
  remainingPlanned: number,
): number {
  const total = held + remainingPlanned
  if (total <= 0) return 0
  return Number((((attended + remainingPlanned) / total) * 100).toFixed(1))
}
