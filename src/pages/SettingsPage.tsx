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
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import {
  MOCK_HOLIDAYS,
  MOCK_SEMESTER,
  MOCK_SUBJECTS,
  MOCK_TIMETABLE,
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
  const { user, profile, signOut, updateProfileName, deleteAccount } = useAuth()
  const navigate = useNavigate()
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [nameSaved, setNameSaved] = useState(false)
  const [savingName, setSavingName] = useState(false)
  const [defaultTarget, setDefaultTarget] = useState(String(MOCK_SEMESTER.defaultAttendanceTarget))
  const [notifyDeadlines, setNotifyDeadlines] = useState(true)
  const [notifyAttendance, setNotifyAttendance] = useState(true)
  const [notifyExams, setNotifyExams] = useState(true)

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Student'
  const displayEmail = user?.email ?? '—'

  const handleStartEditName = () => {
    setNameDraft(displayName)
    setNameError(null)
    setNameSaved(false)
    setEditingName(true)
  }

  const handleSaveName = async () => {
    setNameError(null)
    setNameSaved(false)
    setSavingName(true)
    const result = await updateProfileName(nameDraft)
    setSavingName(false)
    if (result.error) {
      setNameError(result.error)
      return
    }
    setEditingName(false)
    setNameSaved(true)
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    await signOut()
    setLoggingOut(false)
    navigate('/login', { replace: true })
  }

  const closeDeleteModal = () => {
    if (deleting) return
    setDeleteModalOpen(false)
    setDeleteConfirmText('')
    setDeleteError(null)
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return
    setDeleteError(null)
    setDeleting(true)
    const result = await deleteAccount()
    setDeleting(false)

    if (result.error) {
      setDeleteError(result.error)
      return
    }

    setDeleteModalOpen(false)
    navigate('/login', { replace: true })
  }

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
                  aria-label={item.label}
                  onClick={item.toggle}
                  className={`vision-focus-ring inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-[2px] transition-colors ${
                    item.checked
                      ? 'border-[var(--vision-primary)] bg-[var(--vision-primary-soft)]'
                      : 'border-[var(--vision-glass-border)] bg-[var(--vision-surface-lowest)]/60'
                  }`}
                >
                  <span
                    className={`block h-[18px] w-[18px] rounded-full transition-transform duration-[180ms] ease-out ${
                      item.checked
                        ? 'translate-x-[20px] bg-[var(--vision-primary)]'
                        : 'translate-x-0 bg-[var(--vision-text-muted)]'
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
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                Account &amp; Danger Zone
              </h2>
              <p className="mt-1 text-[13px] text-[var(--vision-text-secondary)]">
                Signed in as <strong>{displayName}</strong> ({displayEmail})
              </p>
              {nameSaved && !editingName && (
                <p className="mt-1 text-[12px] text-[var(--vision-primary)]" role="status">
                  Display name updated.
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2.5 sm:shrink-0">
              {!editingName && (
                <Button variant="secondary" icon="edit" onClick={handleStartEditName}>
                  Edit name
                </Button>
              )}
              <Button variant="secondary" icon="logout" disabled={loggingOut} onClick={handleLogout}>
                {loggingOut ? 'Logging out...' : 'Log out'}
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

          {editingName && (
            <GlassRow className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Full name"
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  error={nameError ?? undefined}
                  disabled={savingName}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="quiet"
                  size="sm"
                  disabled={savingName}
                  onClick={() => {
                    setEditingName(false)
                    setNameError(null)
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  icon="check"
                  disabled={savingName}
                  onClick={handleSaveName}
                >
                  {savingName ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </GlassRow>
          )}
        </div>
      </GlassCard>

      <Modal
        open={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Delete Account?"
        description="This permanently deletes your account and all owned semesters, attendance logs, syllabi, tasks, and marks."
        footer={
          <>
            <Button variant="quiet" disabled={deleting} onClick={closeDeleteModal}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              icon="delete_forever"
              disabled={deleteConfirmText !== 'DELETE' || deleting}
              onClick={handleDeleteAccount}
            >
              {deleting ? 'Deleting...' : 'Permanently delete'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <p className="text-[13px] leading-6 text-[var(--vision-text-secondary)]">
            This action cannot be undone. Type <strong className="vision-tabular text-[var(--vision-error)]">DELETE</strong> below to confirm permanent deletion of <strong>{displayEmail}</strong> and all associated data.
          </p>
          <Input
            label="Confirmation"
            placeholder="Type DELETE to confirm"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            disabled={deleting}
            autoComplete="off"
          />
          {deleteError && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
            >
              {deleteError}
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
