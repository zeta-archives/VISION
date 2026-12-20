import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Input } from '../../components/ui'

export function ResetPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [previewNotice, setPreviewNotice] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter the email address associated with your account.')
      setPreviewNotice(null)
      return
    }

    setError(undefined)
    setPreviewNotice(
      'Phase 2 UI preview — password reset emails via Supabase Auth will be wired in Phase 3.',
    )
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
        />

        <Button type="submit" variant="primary" icon="mail" className="w-full">
          Send reset link
        </Button>
      </form>

      {previewNotice && (
        <div
          role="status"
          className="vision-glass-row flex items-start gap-2.5 border-[var(--vision-tertiary-border)] bg-[var(--vision-tertiary-soft)] p-3.5 text-[13px]"
        >
          <Badge tone="tertiary" icon="info">
            UI Preview
          </Badge>
          <span className="text-[12px] leading-5 text-[var(--vision-text-secondary)]">
            {previewNotice}
          </span>
        </div>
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
