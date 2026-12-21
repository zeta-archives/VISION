import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/layout/PageHeader'
import {
  HolidaysSection,
  SemesterSection,
  SubjectsSection,
  TimetableSection,
} from '../components/settings'
import {
  Badge,
  Button,
  GlassCard,
  GlassRow,
  Icon,
  Input,
  Modal,
} from '../components/ui'
import { useAcademic } from '../contexts/AcademicContext'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { useAcademicsData } from '../hooks/useAcademicsData'
import { useTasksData } from '../hooks/useTasksData'
import { exportAccountBackupJson, openPrintableSemesterReport } from '../services/export'

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const {
    user,
    profile,
    signOut,
    updateProfileName,
    updateDefaultAttendanceTarget,
    deleteAccount,
  } = useAuth()
  const {
    activeSemester,
    subjects,
    holidays,
    lectures,
    error: academicError,
    sectionErrors: academicSectionErrors,
  } = useAcademic()
  const {
    topics,
    revisions,
    assessments,
    sectionErrors: academicsSectionErrors,
  } = useAcademicsData()
  const { assignments, tasks, sectionErrors: tasksSectionErrors } = useTasksData()

  const reportDataErrors = [
    academicSectionErrors.subjects ? `Subjects: ${academicSectionErrors.subjects}` : null,
    academicSectionErrors.holidays ? `Holidays: ${academicSectionErrors.holidays}` : null,
    academicSectionErrors.lectures ? `Lectures: ${academicSectionErrors.lectures}` : null,
    academicsSectionErrors.topics ? `Syllabus topics: ${academicsSectionErrors.topics}` : null,
    academicsSectionErrors.revisions ? `Revisions: ${academicsSectionErrors.revisions}` : null,
    academicsSectionErrors.assessments ? `Assessments: ${academicsSectionErrors.assessments}` : null,
    tasksSectionErrors.assignments ? `Assignments: ${tasksSectionErrors.assignments}` : null,
    tasksSectionErrors.tasks ? `Tasks: ${tasksSectionErrors.tasks}` : null,
  ].filter((item): item is string => item !== null)
  const hasReportErrors = reportDataErrors.length > 0
  const navigate = useNavigate()

  const [exportingJson, setExportingJson] = useState(false)
  const [exportingReport, setExportingReport] = useState(false)
  const [exportFeedback, setExportFeedback] = useState<{
    tone: 'primary' | 'error'
    text: string
  } | null>(null)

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

  const [defaultTarget, setDefaultTarget] = useState(() =>
    String(Number(profile?.default_attendance_target ?? 75)),
  )
  const [targetError, setTargetError] = useState<string | null>(null)
  const [targetSaved, setTargetSaved] = useState(false)
  const [savingTarget, setSavingTarget] = useState(false)

  const [notifyDeadlines, setNotifyDeadlines] = useState(true)
  const [notifyAttendance, setNotifyAttendance] = useState(true)
  const [notifyExams, setNotifyExams] = useState(true)

  useEffect(() => {
    if (profile) {
      setDefaultTarget(String(Number(profile.default_attendance_target)))
    }
  }, [profile])

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Student'
  const displayEmail = user?.email ?? '—'
  const persistedTarget = Number(profile?.default_attendance_target ?? 75)

  const handleSaveTarget = async () => {
    setTargetError(null)
    setTargetSaved(false)
    const num = Number(defaultTarget)
    if (!Number.isFinite(num) || num < 0 || num > 100) {
      setTargetError('Enter a percentage between 0 and 100.')
      return
    }
    setSavingTarget(true)
    const result = await updateDefaultAttendanceTarget(num)
    setSavingTarget(false)
    if (result.error) {
      setTargetError(result.error)
      return
    }
    setTargetSaved(true)
  }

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

  const handleExportJson = async () => {
    if (!user) return
    setExportFeedback(null)
    setExportingJson(true)
    const result = await exportAccountBackupJson(user.id, activeSemester?.id ?? null)
    setExportingJson(false)
    if (result.error || !result.data) {
      setExportFeedback({
        tone: 'error',
        text: `Backup failed: ${result.error ?? 'Unknown error.'}`,
      })
      return
    }
    setExportFeedback({
      tone: 'primary',
      text: `Downloaded ${result.data.filename} (${result.data.rowCount} records across 13 tables).`,
    })
  }

  const handleExportReport = () => {
    if (!activeSemester) {
      setExportFeedback({
        tone: 'error',
        text: 'Create and activate a semester first to generate a semester report.',
      })
      return
    }
    if (hasReportErrors) {
      setExportFeedback({
        tone: 'error',
        text: 'Cannot print a complete report while some semester data failed to load. Retry or fix the error above first.',
      })
      return
    }
    setExportFeedback(null)
    setExportingReport(true)
    const result = openPrintableSemesterReport({
      userName: displayName,
      userEmail: displayEmail,
      defaultTarget: persistedTarget,
      semester: activeSemester,
      subjects,
      holidays,
      lectures,
      topics,
      assignments,
      tasks,
      revisions,
      assessments,
    })
    setExportingReport(false)
    if (result.error) {
      setExportFeedback({ tone: 'error', text: result.error })
    } else {
      setExportFeedback({
        tone: 'primary',
        text: 'Opened print preview — choose "Save as PDF" to download your report.',
      })
    }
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
        subtitle="Manage semester setup, subjects, weekly timetable, holidays, attendance rules, appearance, and your account"
      />

      {academicError && (
        <div
          role="alert"
          className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-4 py-3 text-[13px] text-[var(--vision-error)]"
        >
          {academicError}
        </div>
      )}

      {/* Appearance — live theme toggle wired to ThemeContext */}
      <GlassCard>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[18px] font-bold text-[var(--vision-text)]">Appearance</h2>
            <p className="mt-0.5 text-[13px] text-[var(--vision-text-muted)]">
              Dark glass is default. Theme preference is saved locally under{' '}
              <code className="vision-tabular">vision-theme</code>.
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

      {/* Live Semester Management */}
      <SemesterSection />

      {/* Attendance Requirements & Global Default */}
      <GlassCard>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <div>
              <h2 className="text-[18px] font-bold text-[var(--vision-text)]">
                Attendance Requirements
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--vision-text-muted)]">
                Set your global default minimum attendance percentage (applied to newly created subjects; overridable per subject).
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Global default minimum attendance (%)"
                  type="number"
                  step="0.5"
                  min={0}
                  max={100}
                  value={defaultTarget}
                  onChange={(e) => {
                    setDefaultTarget(e.target.value)
                    setTargetSaved(false)
                  }}
                  error={targetError ?? undefined}
                  disabled={savingTarget}
                />
              </div>
              <Button
                variant="primary"
                icon="save"
                disabled={savingTarget}
                onClick={handleSaveTarget}
              >
                {savingTarget ? 'Saving...' : 'Save target'}
              </Button>
            </div>
            {targetSaved && (
              <p className="text-[12px] text-[var(--vision-primary)]" role="status">
                Default attendance target saved ({persistedTarget}%).
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-[var(--vision-text-secondary)]">
              Per-subject thresholds{activeSemester ? ` · ${activeSemester.name}` : ''}
            </span>
            {subjects.length === 0 ? (
              <GlassRow className="text-[13px] text-[var(--vision-text-muted)]">
                {activeSemester
                  ? 'Add subjects below to review or override their minimum attendance thresholds.'
                  : 'Create an active semester first to manage per-subject thresholds.'}
              </GlassRow>
            ) : (
              subjects.map((subject) => {
                const pct = Number(subject.min_attendance_pct)
                return (
                  <GlassRow key={subject.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="truncate text-[13px] text-[var(--vision-text)]">
                      <span className="vision-tabular mr-2 font-semibold text-[var(--vision-text-muted)]">
                        {subject.code}
                      </span>
                      {subject.name}
                    </span>
                    <Badge tone={pct !== persistedTarget ? 'secondary' : 'primary'} mono>
                      {pct}%
                    </Badge>
                  </GlassRow>
                )
              })
            )}
          </div>
        </div>
      </GlassCard>

      {/* Live Subjects & Holidays */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SubjectsSection />
        <HolidaysSection />
      </div>

      {/* Live Weekly Timetable */}
      <TimetableSection />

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
              Download a full JSON backup of all 13 account tables or open a printable semester summary report (Save as PDF via your browser).
            </p>
          </div>
          {activeSemester && hasReportErrors && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[12px] text-[var(--vision-error)]"
            >
              <strong className="font-semibold">Semester Report paused:</strong> some data failed to
              load ({reportDataErrors.join('; ')}). JSON backup still fetches directly from Supabase.
            </div>
          )}
          {exportFeedback && (
            <div
              role={exportFeedback.tone === 'error' ? 'alert' : 'status'}
              className={`vision-glass-row px-3.5 py-2.5 text-[12px] ${
                exportFeedback.tone === 'error'
                  ? 'border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] text-[var(--vision-error)]'
                  : 'border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)] text-[var(--vision-text)]'
              }`}
            >
              {exportFeedback.text}
            </div>
          )}
          <div className="flex flex-wrap gap-2.5">
            <Button
              variant="secondary"
              icon="download"
              disabled={!user || exportingJson}
              onClick={handleExportJson}
            >
              {exportingJson ? 'Exporting...' : 'Export JSON Backup'}
            </Button>
            <Button
              variant="secondary"
              icon="picture_as_pdf"
              disabled={!activeSemester || hasReportErrors || exportingReport}
              onClick={handleExportReport}
            >
              {exportingReport ? 'Preparing...' : 'Semester Report (PDF)'}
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
            This action cannot be undone. Type{' '}
            <strong className="vision-tabular text-[var(--vision-error)]">DELETE</strong> below to
            confirm permanent deletion of <strong>{displayEmail}</strong> and all associated data.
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
