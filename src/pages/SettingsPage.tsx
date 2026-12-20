import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import {
  Badge,
  Button,
  GlassCard,
  GlassRow,
  Icon,
  Input,
  Modal,
} from '../components/ui'
import { useTheme } from '../contexts/ThemeContext'
import {
  MOCK_HOLIDAYS,
  MOCK_SEMESTER,
  MOCK_SUBJECTS,
  MOCK_TIMETABLE,
  MOCK_USER,
  getSubjectById,
} from '../data/mockData'

const DAY_NAMES: Record<number, string> = {
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
}

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [defaultTarget, setDefaultTarget] = useState(String(MOCK_SEMESTER.defaultAttendanceTarget))
  const [notifyDeadlines, setNotifyDeadlines] = useState(true)
  const [notifyAttendance, setNotifyAttendance] = useState(true)
  const [notifyExams, setNotifyExams] = useState(true)

  return (
    <div className="vision-enter flex flex-col gap-6">
      <PageHeader
        title="Settings"
        subtitle="Manage semester setup, attendance rules, appearance, backups, and account preferences"
      />

      {/* Appearance — live theme toggle wired to ThemeContext */}
      <GlassCard>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">Appearance</h2>
            <p className="mt-0.5 text-[13px] text-[var(--vision-text-muted)]">
              Dark glass is default. Theme preference is saved locally under <code className="vision-tabular">vision-theme</code>.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-[var(--vision-glass-border)] bg-[var(--vision-glass-row)] p-1">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`vision-focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                theme === 'dark'
                  ? 'bg-[var(--vision-primary)] text-[var(--vision-on-primary)]'
                  : 'text-[var(--vision-text-secondary)] hover:text-[var(--vision-text)]'
              }`}
            >
              <Icon name="dark_mode" size={16} />
              Dark
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              className={`vision-focus-ring inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                theme === 'light'
                  ? 'bg-[var(--vision-primary)] text-[var(--vision-on-primary)]'
                  : 'text-[var(--vision-text-secondary)] hover:text-[var(--vision-text)]'
              }`}
            >
              <Icon name="light_mode" size={16} />
              Light
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Semester Details & Attendance Requirements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard>
          <h2 className="mb-4 text-[18px] font-bold text-[var(--vision-text)]">
            Semester Details
          </h2>
          <div className="flex flex-col gap-3.5">
            <Input label="Semester name" defaultValue={MOCK_SEMESTER.name} />
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Input label="Start date" type="date" defaultValue={MOCK_SEMESTER.startDate} />
              <Input label="End date" type="date" defaultValue={MOCK_SEMESTER.endDate} />
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Input label="Mid-Sem exams" type="date" defaultValue={MOCK_SEMESTER.midSemStart} />
              <Input label="End-Sem exams" type="date" defaultValue={MOCK_SEMESTER.endSemStart} />
            </div>
            <p className="text-[12px] text-[var(--vision-text-muted)]">
              Default working days: Monday–Friday. Weekends are excluded unless an extra lecture is added.
            </p>
          </div>
        </GlassCard>

        <GlassCard>
          <h2 className="mb-4 text-[18px] font-bold text-[var(--vision-text)]">
            Attendance Requirements
          </h2>
          <div className="flex flex-col gap-4">
            <Input
              label="Global default minimum attendance (%)"
              type="number"
              min={1}
              max={100}
              value={defaultTarget}
              onChange={(e) => setDefaultTarget(e.target.value)}
              hint="Applied to new subjects. Individual subjects can override this threshold."
            />
            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-semibold text-[var(--vision-text-secondary)]">
                Per-subject thresholds
              </span>
              {MOCK_SUBJECTS.map((subject) => (
                <GlassRow key={subject.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="truncate text-[13px] text-[var(--vision-text)]">
                    <span className="vision-tabular mr-2 font-semibold text-[var(--vision-text-muted)]">
                      {subject.code}
                    </span>
                    {subject.name}
                  </span>
                  <Badge
                    tone={subject.minAttendancePct !== 75 ? 'secondary' : 'primary'}
                    mono
                  >
                    {subject.minAttendancePct}%
                  </Badge>
                </GlassRow>
              ))}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Subjects & Credits + Holidays */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
              Subjects &amp; Credits
            </h2>
            <Badge tone="neutral" mono>
              {MOCK_SUBJECTS.reduce((s, sub) => s + sub.credits, 0)} credits total
            </Badge>
          </div>
          <div className="flex flex-col gap-2">
            {MOCK_SUBJECTS.map((subject) => (
              <GlassRow key={subject.id} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: subject.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-[var(--vision-text)]">
                      {subject.code} · {subject.name}
                    </div>
                    <div className="text-[11px] text-[var(--vision-text-muted)]">
                      {subject.faculty} · {subject.room}
                    </div>
                  </div>
                </div>
                <span className="vision-tabular shrink-0 text-[12px] font-semibold text-[var(--vision-text-secondary)]">
                  {subject.credits} cr
                </span>
              </GlassRow>
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <h2 className="mb-4 text-[18px] font-bold text-[var(--vision-text)]">
            Holidays &amp; Non-Teaching Days
          </h2>
          <div className="flex flex-col gap-2">
            {MOCK_HOLIDAYS.map((hol) => (
              <GlassRow key={hol.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-[var(--vision-text)]">
                    {hol.title}
                  </div>
                  <div className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                    {hol.displayDate}
                  </div>
                </div>
                <Badge tone="neutral">{hol.type}</Badge>
              </GlassRow>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Weekly Timetable overview */}
      <GlassCard>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">Weekly Timetable</h2>
            <p className="text-[12px] text-[var(--vision-text-muted)]">
              Editing recurring rules only regenerates future pending lectures.
            </p>
          </div>
          <Button variant="secondary" size="sm" icon="edit_calendar" disabled>
            Edit rules (Phase 3)
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((day) => {
            const slots = MOCK_TIMETABLE.filter((s) => s.dayOfWeek === day)
            return (
              <GlassRow key={day} className="flex flex-col gap-2">
                <div className="text-[12px] font-bold tracking-[0.04em] text-[var(--vision-text-secondary)] uppercase">
                  {DAY_NAMES[day]}
                </div>
                {slots.map((slot) => {
                  const subject = getSubjectById(slot.subjectId)
                  return (
                    <div
                      key={slot.id}
                      className="rounded-[10px] border border-[var(--vision-glass-border-subtle)] bg-[var(--vision-surface-lowest)]/35 px-2.5 py-1.5"
                    >
                      <div className="vision-tabular text-[11px] font-semibold text-[var(--vision-primary)]">
                        {subject?.code}
                      </div>
                      <div className="vision-tabular text-[11px] text-[var(--vision-text-muted)]">
                        {slot.startTime}–{slot.endTime}
                      </div>
                    </div>
                  )
                })}
              </GlassRow>
            )
          })}
        </div>
      </GlassCard>

      {/* Notifications & Export */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard>
          <h2 className="mb-4 text-[18px] font-bold text-[var(--vision-text)]">Notifications</h2>
          <div className="flex flex-col gap-2.5">
            {[
              {
                label: 'Assignment deadlines',
                desc: 'Remind 24 hours before due time',
                checked: notifyDeadlines,
                toggle: () => setNotifyDeadlines((v) => !v),
              },
              {
                label: 'Attendance alerts',
                desc: 'Warn when approaching or below target',
                checked: notifyAttendance,
                toggle: () => setNotifyAttendance((v) => !v),
              },
              {
                label: 'Exams & events',
                desc: 'Upcoming tests and custom events',
                checked: notifyExams,
                toggle: () => setNotifyExams((v) => !v),
              },
            ].map((item) => (
              <GlassRow key={item.label} className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-semibold text-[var(--vision-text)]">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-[var(--vision-text-muted)]">{item.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  onClick={item.toggle}
                  className={`vision-focus-ring relative h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
                    item.checked
                      ? 'border-[var(--vision-primary)] bg-[var(--vision-primary-soft)]'
                      : 'border-[var(--vision-glass-border)] bg-[var(--vision-surface-lowest)]/60'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4.5 w-4.5 rounded-full transition-transform ${
                      item.checked
                        ? 'translate-x-5 bg-[var(--vision-primary)]'
                        : 'translate-x-0.5 bg-[var(--vision-text-muted)]'
                    }`}
                  />
                </button>
              </GlassRow>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
              Export &amp; Backup
            </h2>
            <p className="mt-1 text-[13px] text-[var(--vision-text-muted)]">
              Download your semester data as JSON backup or export a PDF semester summary once connected in Phase 4.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" icon="download" disabled>
              Export JSON Backup
            </Button>
            <Button variant="secondary" icon="picture_as_pdf" disabled>
              Semester Report (PDF)
            </Button>
          </div>
        </GlassCard>
      </div>

      {/* Account & Danger Zone */}
      <GlassCard className="border-[var(--vision-error-border)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
              Account &amp; Danger Zone
            </h2>
            <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
              Signed in as <strong>{MOCK_USER.name}</strong> ({MOCK_USER.email}) · Preview profile
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" icon="logout" onClick={() => navigate('/login')}>
              Log out
            </Button>
            <Button
              variant="destructive"
              icon="delete_forever"
              onClick={() => setDeleteModalOpen(true)}
            >
              Delete account
            </Button>
          </div>
        </div>
      </GlassCard>

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Account?"
        description="This action permanently deletes your account and all owned semesters, attendance logs, syllabi, tasks, and marks."
        footer={
          <>
            <Button variant="quiet" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              icon="delete_forever"
              onClick={() => setDeleteModalOpen(false)}
            >
              Confirm (UI preview)
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
          Account deletion is disabled in Phase 2 UI preview. Once Supabase Auth and RLS cascade policies are wired in Phase 3, confirming this action will remove your profile and all associated records.
        </p>
      </Modal>
    </div>
  )
}
