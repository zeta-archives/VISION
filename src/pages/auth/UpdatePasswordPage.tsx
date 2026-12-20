import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Input } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'

type FormErrors = {
  password?: string
  confirmPassword?: string
}

export function UpdatePasswordPage() {
  const navigate = useNavigate()
  const { user, loading, isPasswordRecovery, isConfigured, updatePassword } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  const canUpdate = Boolean(isPasswordRecovery || user)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: FormErrors = {}

    if (password.length < 8) {
      nextErrors.password = 'Use at least 8 characters for your new password.'
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    setErrors(nextErrors)
    setSubmitError(null)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    const result = await updatePassword(password)
    setSubmitting(false)

    if (result.error) {
      setSubmitError(result.error)
      return
    }

    setSuccess(true)
    setTimeout(() => {
      navigate('/', { replace: true })
    }, 900)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-6">
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--vision-primary-border)] border-t-[var(--vision-primary)]"
          aria-hidden="true"
        />
        <span className="text-[13px] text-[var(--vision-text-secondary)]">
          Verifying recovery session...
        </span>
      </div>
    )
  }

  if (!isConfigured) {
    return (
      <div className="flex flex-col gap-4">
        <Badge tone="error" icon="warning">
          Supabase not configured
        </Badge>
        <p className="text-[13px] leading-5 text-[var(--vision-text-secondary)]">
          Add your Supabase environment keys and restart the dev server before updating passwords.
        </p>
        <Link
          to="/login"
          className="vision-focus-ring rounded text-[13px] font-semibold text-[var(--vision-primary)] hover:underline"
        >
          Back to log in
        </Link>
      </div>
    )
  }

  if (!canUpdate && !success) {
    return (
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-[24px] font-bold leading-tight text-[var(--vision-text)]">
            Reset link required
          </h1>
          <p className="mt-1.5 text-[14px] text-[var(--vision-text-secondary)]">
            Open the password reset link sent to your email, or request a new one below.
          </p>
        </div>
        <Button
          variant="primary"
          icon="mail"
          className="w-full"
          onClick={() => navigate('/reset-password')}
        >
          Request reset link
        </Button>
        <p className="text-center text-[13px] text-[var(--vision-text-muted)]">
          <Link
            to="/login"
            className="vision-focus-ring rounded font-semibold text-[var(--vision-primary)] hover:underline"
          >
            Back to log in
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[24px] font-bold leading-tight text-[var(--vision-text)]">
          Set new password
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--vision-text-secondary)]">
          Choose a strong password for your VISION account.
        </p>
      </div>

      {success ? (
        <div
          role="status"
          className="vision-glass-row flex flex-col gap-2.5 border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)] p-4 text-[13px] text-[var(--vision-text)]"
        >
          <Badge tone="primary" icon="check_circle">
            Password updated
          </Badge>
          <p className="text-[12px] text-[var(--vision-text-secondary)]">
            Redirecting to your dashboard...
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="New password"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            disabled={submitting}
          />
          <Input
            label="Confirm new password"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={errors.confirmPassword}
            disabled={submitting}
          />

          {submitError && (
            <div
              role="alert"
              className="vision-glass-row border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] px-3.5 py-2.5 text-[13px] text-[var(--vision-error)]"
            >
              {submitError}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            icon="lock_reset"
            className="w-full"
            disabled={submitting}
          >
            {submitting ? 'Updating...' : 'Update password'}
          </Button>
        </form>
      )}
    </div>
  )
}
