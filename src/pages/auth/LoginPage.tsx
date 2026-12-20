import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Input } from '../../components/ui'
import { useAuth } from '../../contexts/AuthContext'

type FormErrors = {
  email?: string
  password?: string
}

export function LoginPage() {
  const navigate = useNavigate()
  const { signIn, isConfigured } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: FormErrors = {}

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.'
    }

    setErrors(nextErrors)
    setSubmitError(null)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    const result = await signIn(email, password)
    setSubmitting(false)

    if (result.error) {
      setSubmitError(result.error)
      return
    }

    navigate('/', { replace: true })
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[24px] font-bold leading-tight text-[var(--vision-text)]">
          Welcome back
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--vision-text-secondary)]">
          Sign in to open your private semester workspace.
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
            Supabase environment variables are missing. Configure them and restart the dev server to enable sign-in.
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Input
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@campus.edu"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          disabled={!isConfigured || submitting}
        />
        <Input
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          disabled={!isConfigured || submitting}
        />

        <div className="flex items-center justify-end">
          <Link
            to="/reset-password"
            className="vision-focus-ring rounded text-[12px] font-medium text-[var(--vision-tertiary)] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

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
          icon="login"
          className="w-full"
          disabled={!isConfigured || submitting}
        >
          {submitting ? 'Signing in...' : 'Log in'}
        </Button>
      </form>

      <p className="text-center text-[13px] text-[var(--vision-text-muted)]">
        New to VISION?{' '}
        <Link
          to="/signup"
          className="vision-focus-ring rounded font-semibold text-[var(--vision-primary)] hover:underline"
        >
          Create account
        </Link>
      </p>
    </div>
  )
}
