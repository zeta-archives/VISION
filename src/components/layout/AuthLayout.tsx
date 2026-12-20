import { Link, Outlet } from 'react-router-dom'
import { GlassCard } from '../ui'
import { AmbientGlows } from './AmbientGlows'

export function AuthLayout() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center p-4 sm:p-6">
      <AmbientGlows />
      <main className="relative z-10 flex w-full max-w-[440px] flex-col items-center gap-6">
        <Link to="/login" className="vision-focus-ring flex items-center gap-3 rounded-full px-2 py-1">
          <span className="flex h-10 w-10 items-center justify-center rounded-[14px] border border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)]">
            <span className="material-symbols-outlined text-[22px] text-[var(--vision-primary)]" aria-hidden="true">
              visibility
            </span>
          </span>
          <span
            className="text-[22px] font-bold tracking-[0.1em] text-[var(--vision-text)]"
            style={{ fontFamily: 'var(--vision-font-display)' }}
          >
            VISION
          </span>
        </Link>

        <GlassCard className="vision-enter w-full">
          <Outlet />
        </GlassCard>

        <p className="text-center text-[12px] text-[var(--vision-text-muted)]">
          Personal academic command centre · Dark glass UI preview
        </p>
      </main>
    </div>
  )
}
