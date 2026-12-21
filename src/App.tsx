import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { PublicOnlyRoute } from './components/auth/PublicOnlyRoute'
import { AppShell } from './components/layout/AppShell'
import { AuthLayout } from './components/layout/AuthLayout'
import { GlassCard } from './components/ui'
import { NotFoundPage } from './pages/NotFoundPage'

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })))
const AttendancePage = lazy(() =>
  import('./pages/AttendancePage').then((m) => ({ default: m.AttendancePage })),
)
const AcademicsPage = lazy(() =>
  import('./pages/AcademicsPage').then((m) => ({ default: m.AcademicsPage })),
)
const CalendarPage = lazy(() =>
  import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage })),
)
const TasksPage = lazy(() => import('./pages/TasksPage').then((m) => ({ default: m.TasksPage })))
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })),
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)

const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const SignupPage = lazy(() =>
  import('./pages/auth/SignupPage').then((m) => ({ default: m.SignupPage })),
)
const ResetPasswordPage = lazy(() =>
  import('./pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
)
const UpdatePasswordPage = lazy(() =>
  import('./pages/auth/UpdatePasswordPage').then((m) => ({ default: m.UpdatePasswordPage })),
)

function LoadingCard({ label }: { label: string }) {
  return (
    <GlassCard compact className="relative z-10 flex items-center gap-3 px-6 py-4">
      <span
        className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--vision-primary-border)] border-t-[var(--vision-primary)]"
        aria-hidden="true"
      />
      <span className="text-[13px] font-medium text-[var(--vision-text-secondary)]">{label}</span>
    </GlassCard>
  )
}

function AppRouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <LoadingCard label="Loading view..." />
    </div>
  )
}

function AuthRouteFallback() {
  return (
    <div className="flex items-center justify-center gap-3 py-10">
      <span
        className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--vision-primary-border)] border-t-[var(--vision-primary)]"
        aria-hidden="true"
      />
      <span className="text-[13px] font-medium text-[var(--vision-text-secondary)]">
        Loading...
      </span>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route element={<PublicOnlyRoute />}>
            <Route
              path="/login"
              element={
                <Suspense fallback={<AuthRouteFallback />}>
                  <LoginPage />
                </Suspense>
              }
            />
            <Route
              path="/signup"
              element={
                <Suspense fallback={<AuthRouteFallback />}>
                  <SignupPage />
                </Suspense>
              }
            />
          </Route>
          <Route
            path="/reset-password"
            element={
              <Suspense fallback={<AuthRouteFallback />}>
                <ResetPasswordPage />
              </Suspense>
            }
          />
          <Route
            path="/update-password"
            element={
              <Suspense fallback={<AuthRouteFallback />}>
                <UpdatePasswordPage />
              </Suspense>
            }
          />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route
              path="/"
              element={
                <Suspense fallback={<AppRouteFallback />}>
                  <HomePage />
                </Suspense>
              }
            />
            <Route
              path="/attendance"
              element={
                <Suspense fallback={<AppRouteFallback />}>
                  <AttendancePage />
                </Suspense>
              }
            />
            <Route
              path="/academics"
              element={
                <Suspense fallback={<AppRouteFallback />}>
                  <AcademicsPage />
                </Suspense>
              }
            />
            <Route
              path="/calendar"
              element={
                <Suspense fallback={<AppRouteFallback />}>
                  <CalendarPage />
                </Suspense>
              }
            />
            <Route
              path="/tasks"
              element={
                <Suspense fallback={<AppRouteFallback />}>
                  <TasksPage />
                </Suspense>
              }
            />
            <Route
              path="/analytics"
              element={
                <Suspense fallback={<AppRouteFallback />}>
                  <AnalyticsPage />
                </Suspense>
              }
            />
            <Route
              path="/settings"
              element={
                <Suspense fallback={<AppRouteFallback />}>
                  <SettingsPage />
                </Suspense>
              }
            />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
