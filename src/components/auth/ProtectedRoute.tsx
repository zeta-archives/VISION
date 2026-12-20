import { Navigate, Outlet } from 'react-router-dom'
import { AmbientGlows } from '../layout/AmbientGlows'
import { GlassCard } from '../ui'
import { useAuth } from '../../contexts/AuthContext'

function AuthLoadingScreen() {
  return (
    <div className="relative flex min-h-dvh items-center justify-center p-4">
      <AmbientGlows />
      <GlassCard compact className="relative z-10 flex items-center gap-3 px-6 py-4">
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--vision-primary-border)] border-t-[var(--vision-primary)]"
          aria-hidden="true"
        />
        <span className="text-[13px] font-medium text-[var(--vision-text-secondary)]">
          Checking session...
        </span>
      </GlassCard>
    </div>
  )
}

export function ProtectedRoute() {
  const { user, loading, isPasswordRecovery } = useAuth()

  if (loading) {
    return <AuthLoadingScreen />
  }

  if (isPasswordRecovery) {
    return <Navigate to="/update-password" replace />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
