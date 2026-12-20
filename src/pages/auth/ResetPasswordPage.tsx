import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Input } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'

export function ResetPasswordPage() {
  const { resetPasswordForEmail, isConfigured } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter the email address associated with your account.')
      setSubmitError(null)
      return
    }

    setError(undefined)
    setSubmitError(null)
    setSubmitting(true)
    const result = await resetPasswordForEmail(email)
    setSubmitting(false)

    if (result.error) {
      setSubmitError(result.error)
      return
    }

    setSentTo(email.trim())
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[24px] font-bold leading-tight text-[var(--vision-text)]">
          Reset password
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--vision-text-secondary)]">
          Enter your email and we will send a secure link to choose a new password.
        </p>
      </div>

      {!isConfigured && (
        <div
          role="alert"
          className="vision-glass-row flex items-start gap-2.5 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] p-3.5 text-[12px] text-[var(--vision-text)]"
        >
          <Badge tone="error" icon="warning">
            Setup required
          </Badge>
          <span className="text-[var(--vision-text-secondary)]">
            Supabase environment variables are missing. Configure them and restart the dev server to enable password resets.
          </span>
        </div>
      )}

      {sentTo ? (
        <div
          role="status"
          className="vision-glass-row flex flex-col gap-2.5 border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)] p-4 text-[13px]"
        >
          <Badge tone="primary" icon="mark_email_read">
            Reset link sent
          </Badge>
          <span className="text-[12px] leading-5 text-[var(--vision-text-secondary)]">
            If an account exists for <strong>{sentTo}</strong>, you will receive an email with instructions to set a new password.
          </span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@campus.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
            disabled={!isConfigured || submitting}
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
            icon="mail"
            className="w-full"
            disabled={!isConfigured || submitting}
          >
            {submitting ? 'Sending...' : 'Send reset link'}
          </Button>
        </form>
      )}

      <p className="text-center text-[13px] text-[var(--vision-text-muted)]">
        Remembered your password?{' '}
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
