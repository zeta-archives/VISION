import { Link } from 'react-router-dom'
import { AmbientGlows } from '../components/layout/AmbientGlows'
import { GlassCard, Icon } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'

export function NotFoundPage() {
  const { user, loading } = useAuth()
  const targetHref = !loading && !user ? '/login' : '/'
  const targetLabel = !loading && !user ? 'Go to Login' : 'Back to Home'
  const targetIcon = !loading && !user ? 'login' : 'home'

  return (
    <div className="relative flex min-h-dvh items-center justify-center p-6">
      <AmbientGlows />
      <GlassCard className="relative z-10 flex w-full max-w-md flex-col items-center gap-4 text-center">
        <span className="vision-tabular rounded-full border border-[var(--vision-glass-border)] bg-[var(--vision-glass-row)] px-3 py-1 text-[12px] font-semibold text-[var(--vision-text-muted)]">
          404
        </span>
        <div>
          <h1
            className="text-[22px] font-bold text-[var(--vision-text)]"
            style={{ fontFamily: 'var(--vision-font-display)' }}
          >
            Page not found
          </h1>
          <p className="mt-1.5 text-[13px] leading-6 text-[var(--vision-text-muted)]">
            The page you requested does not exist or may have moved.
          </p>
        </div>
        <div className="pt-1">
          <Link
            to={targetHref}
            className="vision-focus-ring inline-flex items-center justify-center gap-2 rounded-full bg-[var(--vision-primary)] px-4 py-2 text-[13px] font-semibold text-[var(--vision-on-primary)] transition-opacity hover:opacity-90"
          >
            <Icon name={targetIcon} size={16} />
            {targetLabel}
          </Link>
        </div>
      </GlassCard>
    </div>
  )
}
