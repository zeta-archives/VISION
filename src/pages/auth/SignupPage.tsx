import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Input } from '../../components/ui'

type FormErrors = {
  fullName?: string
  email?: string
  password?: string
}

export function SignupPage() {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FormErrors>({})
  const [previewNotice, setPreviewNotice] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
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
    if (Object.keys(nextErrors).length > 0) {
      setPreviewNotice(null)
      return
    }

    setPreviewNotice('Phase 2 UI preview — real Supabase sign-up and the 5-account limit trigger connect in Phase 3.')
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="mb-2.5">
          <Badge tone="secondary" icon="group">
            Open to first 5 accounts
          </Badge>
        </div>
        <h1 className="text-[24px] font-bold leading-tight text-[var(--vision-text)]">
          Create account
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--vision-text-secondary)]">
          VISION is capped at five registered accounts. Each account receives a private, isolated semester workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Input
          label="Full name"
          type="text"
          name="fullName"
          autoComplete="name"
          placeholder="Aarav Mehta"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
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
          hint="Passwords are stored securely by Supabase Auth once connected."
        />

        <Button type="submit" variant="primary" icon="person_add" className="w-full">
          Create account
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
