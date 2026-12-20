import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Input } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'

type FormErrors = {
  fullName?: string
  email?: string
  password?: string
}

export function SignupPage() {
  const navigate = useNavigate()
  const { signUp, isConfigured } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [registrationClosed, setRegistrationClosed] = useState(false)
  const [checkingCap, setCheckingCap] = useState(isConfigured)

  useEffect(() => {
    if (!isConfigured || !supabase) {
      setCheckingCap(false)
      return
    }

    let cancelled = false
    supabase.rpc('is_registration_open').then(
      ({ data, error }) => {
        if (cancelled) return
        // Only disable the form when the RPC explicitly returns false.
        if (!error && data === false) {
          setRegistrationClosed(true)
        }
        setCheckingCap(false)
      },
      () => {
        if (cancelled) return
        // Leave form usable on transient RPC errors; database cap trigger still enforces limit.
        setCheckingCap(false)
      },
    )

    return () => {
      cancelled = true
    }
  }, [isConfigured])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (registrationClosed) return

    const nextErrors: FormErrors = {}
    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Enter your full name.'
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (password.length < 8) {
      nextErrors.password = 'Use at least 8 characters for your password.'
    }

    setErrors(nextErrors)
    setSubmitError(null)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    const result = await signUp(fullName, email, password)
    setSubmitting(false)

    if (result.error) {
      if (result.error === 'Registration limit of 5 accounts reached.') {
        setRegistrationClosed(true)
      }
      setSubmitError(result.error)
      return
    }

    if (result.needsEmailConfirmation) {
      setConfirmationEmail(email.trim())
      return
    }

    navigate('/', { replace: true })
  }

  const formDisabled = !isConfigured || registrationClosed || submitting

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="mb-2.5">
          <Badge tone={registrationClosed ? 'error' : 'secondary'} icon="group">
            {registrationClosed ? 'Registration full (5/5)' : 'Open to first 5 accounts'}
          </Badge>
        </div>
        <h1 className="text-[24px] font-bold leading-tight text-[var(--vision-text)]">
          Create account
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--vision-text-secondary)]">
          VISION is capped at five registered accounts. Each account receives a private, isolated semester workspace.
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
            Supabase environment variables are missing. Configure them and restart the dev server to enable sign-up.
          </span>
        </div>
      )}

      {registrationClosed && (
        <div
          role="alert"
          className="vision-glass-row flex flex-col gap-2.5 border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] p-3.5 text-[13px] text-[var(--vision-text)]"
        >
          <div className="font-semibold text-[var(--vision-error)]">
            Registration limit of 5 accounts reached.
          </div>
          <p className="text-[12px] text-[var(--vision-text-secondary)]">
            New registrations are closed. Existing members can continue to log in.
          </p>
          <Link
            to="/login"
            className="vision-focus-ring w-fit rounded text-[12px] font-semibold text-[var(--vision-primary)] hover:underline"
          >
            Go to log in
          </Link>
        </div>
      )}

      {confirmationEmail ? (
        <div
          role="status"
          className="vision-glass-row flex flex-col gap-2.5 border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)] p-4 text-[13px] text-[var(--vision-text)]"
        >
          <Badge tone="primary" icon="mark_email_read">
            Check your email
          </Badge>
          <p className="text-[13px] leading-5 text-[var(--vision-text-secondary)]">
            We sent a verification link to <strong>{confirmationEmail}</strong>. Confirm your email address, then log in to access VISION.
          </p>
          <Link
            to="/login"
            className="vision-focus-ring mt-1 w-fit rounded text-[13px] font-semibold text-[var(--vision-primary)] hover:underline"
          >
            Continue to log in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <Input
            label="Full name"
            type="text"
            name="fullName"
            autoComplete="name"
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={errors.fullName}
            disabled={formDisabled}
          />
          <Input
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@campus.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            disabled={formDisabled}
          />
          <Input
            label="Password"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            hint="Passwords are managed securely by Supabase Auth."
            disabled={formDisabled}
          />

          {submitError && !registrationClosed && (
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
            icon="person_add"
            className="w-full"
            disabled={formDisabled || checkingCap}
          >
            {submitting
              ? 'Creating account...'
              : checkingCap
                ? 'Checking availability...'
                : 'Create account'}
          </Button>
        </form>
      )}

      <p className="text-center text-[13px] text-[var(--vision-text-muted)]">
        Already have an account?{' '}
        <Link
          to="/login"
          className="vision-focus-ring rounded font-semibold text-[var(--vision-primary)] hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  )
}
