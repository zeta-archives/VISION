import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Input } from '../../components/ui'

type FormErrors = {
  email?: string
  password?: string
}

export function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [previewNotice, setPreviewNotice] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: FormErrors = {}

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setPreviewNotice(null)
      return
    }

    setPreviewNotice('Phase 2 UI preview — real Supabase sign-in will be connected in Phase 3.')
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
        />

        <div className="flex items-center justify-end">
          <Link
            to="/reset-password"
            className="vision-focus-ring rounded text-[12px] font-medium text-[var(--vision-tertiary)] hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" variant="primary" icon="login" className="w-full">
          Log in
        </Button>
      </form>

      {previewNotice && (
        <div
          role="status"
          className="vision-glass-row flex flex-col gap-3 border-[var(--vision-tertiary-border)] bg-[var(--vision-tertiary-soft)] p-3.5 text-[13px] text-[var(--vision-text)]"
        >
          <div className="flex items-center gap-2">
            <Badge tone="tertiary" icon="info">
              UI Preview
            </Badge>
            <span className="text-[12px] text-[var(--vision-text-secondary)]">{previewNotice}</span>
          </div>
          <Button variant="secondary" size="sm" icon="arrow_forward" onClick={() => navigate('/')}>
            Open Dashboard Preview
          </Button>
        </div>
      )}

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
