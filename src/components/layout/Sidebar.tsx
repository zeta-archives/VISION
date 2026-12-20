import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAcademic } from '../../contexts/AcademicContext'
import { useAuth } from '../../contexts/AuthContext'
import { Button, Icon } from '../ui'

type NavItem = {
  label: string
  to: string
  icon: string
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', to: '/', icon: 'dashboard' },
  { label: 'Attendance', to: '/attendance', icon: 'fact_check' },
  { label: 'Academics', to: '/academics', icon: 'menu_book' },
  { label: 'Calendar', to: '/calendar', icon: 'calendar_month' },
  { label: 'Tasks', to: '/tasks', icon: 'task_alt' },
  { label: 'Analytics', to: '/analytics', icon: 'monitoring' },
  { label: 'Settings', to: '/settings', icon: 'settings' },
]

const MOBILE_PRIMARY_ITEMS: NavItem[] = [
  { label: 'Home', to: '/', icon: 'dashboard' },
  { label: 'Attendance', to: '/attendance', icon: 'fact_check' },
  { label: 'Calendar', to: '/calendar', icon: 'calendar_month' },
  { label: 'Tasks', to: '/tasks', icon: 'task_alt' },
]

const MORE_ROUTES = new Set(['/academics', '/analytics', '/settings'])

function BrandBlock({ subtitle }: { subtitle: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 px-2">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)]">
        <span className="material-symbols-outlined text-[20px] text-[var(--vision-primary)]" aria-hidden="true">
          visibility
        </span>
      </div>
      <div className="min-w-0">
        <div
          className="text-[16px] font-bold tracking-[0.08em] text-[var(--vision-text)]"
          style={{ fontFamily: 'var(--vision-font-display)' }}
        >
          VISION
        </div>
        <div className="truncate whitespace-nowrap text-[11px] font-medium text-[var(--vision-text-muted)]">
          {subtitle}
        </div>
      </div>
    </div>
  )
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Primary navigation" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            `vision-focus-ring flex items-center gap-3 rounded-full px-3.5 py-2.5 text-[14px] font-medium transition-[background-color,color,border-color] duration-[180ms] ease-out ${
              isActive ? 'vision-nav-active font-semibold' : 'vision-nav-inactive'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon name={item.icon} size={20} filled={isActive} />
              <span>{item.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

function getDisplayInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'ST'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function ProfileFooter({
  displayName,
  email,
  initials,
  loggingOut,
  onLogout,
}: {
  displayName: string
  email: string
  initials: string
  loggingOut: boolean
  onLogout: () => void
}) {
  return (
    <div className="border-t border-[var(--vision-glass-border-subtle)] pt-3">
      <div className="vision-glass-row flex items-center gap-2.5 p-2.5">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--vision-primary-border)] bg-[var(--vision-primary-soft)] text-[12px] font-bold text-[var(--vision-primary)]"
          aria-hidden="true"
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold text-[var(--vision-text)]">
            {displayName}
          </div>
          <div className="truncate text-[11px] text-[var(--vision-text-muted)]">
            {email}
          </div>
        </div>
      </div>
      <Button
        variant="quiet"
        size="sm"
        icon="logout"
        disabled={loggingOut}
        onClick={onLogout}
        className="mt-2 w-full justify-start px-3"
      >
        {loggingOut ? 'Logging out...' : 'Log out'}
      </Button>
    </div>
  )
}

export function Sidebar() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const { user, profile, signOut } = useAuth()
  const { activeSemester } = useAcademic()
  const navigate = useNavigate()
  const location = useLocation()

  const semesterSubtitle = activeSemester?.name ?? 'No active semester'

  const email = user?.email ?? ''
  const emailPrefix = email ? email.split('@')[0] : 'Student'
  const displayName = profile?.full_name?.trim() || emailPrefix
  const initials = getDisplayInitials(displayName)

  const isMoreActive = MORE_ROUTES.has(location.pathname)

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [drawerOpen])

  const handleLogout = async () => {
    setLoggingOut(true)
    await signOut()
    setLoggingOut(false)
    setDrawerOpen(false)
    navigate('/login', { replace: true })
  }

  return (
    <>
      {/* Desktop persistent 240px glass rail */}
      <aside
        className="vision-glass-nav fixed inset-y-0 left-0 z-30 hidden w-[240px] flex-col justify-between border-r px-3.5 py-5 lg:flex"
        aria-label="Sidebar"
      >
        <div className="flex flex-col gap-6">
          <BrandBlock subtitle={semesterSubtitle} />
          <NavList />
        </div>
        <ProfileFooter
          displayName={displayName}
          email={email}
          initials={initials}
          loggingOut={loggingOut}
          onLogout={handleLogout}
        />
      </aside>

      {/* Mobile / tablet compact top bar */}
      <header className="vision-glass-nav sticky top-0 z-30 flex items-center justify-between border-b px-4 py-3 lg:hidden">
        <BrandBlock subtitle={semesterSubtitle} />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={drawerOpen}
          className="vision-focus-ring inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--vision-glass-border)] bg-[var(--vision-glass-row)] text-[var(--vision-text)] transition-colors hover:bg-[var(--vision-glass-row-hover)]"
        >
          <Icon name="menu" size={22} />
        </button>
      </header>

      {/* Slide-out drawer (tablet / mobile) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[var(--vision-backdrop-overlay)] backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="vision-glass-modal relative z-10 flex h-full w-[272px] max-w-[82vw] flex-col justify-between border-r px-4 py-5">
            <div className="flex flex-col gap-6 overflow-y-auto">
              <div className="flex items-center justify-between gap-2">
                <BrandBlock subtitle={semesterSubtitle} />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="vision-focus-ring inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[var(--vision-text-secondary)] hover:bg-[var(--vision-glass-row-hover)] hover:text-[var(--vision-text)]"
                >
                  <Icon name="close" size={20} />
                </button>
              </div>
              <NavList onNavigate={() => setDrawerOpen(false)} />
            </div>
            <ProfileFooter
              displayName={displayName}
              email={email}
              initials={initials}
              loggingOut={loggingOut}
              onLogout={handleLogout}
            />
          </aside>
        </div>
      )}

      {/* Compact mobile/tablet bottom navigation bar: 4 primary tabs + More */}
      <nav
        aria-label="Quick navigation"
        className="vision-glass-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        {MOBILE_PRIMARY_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `vision-focus-ring flex flex-col items-center justify-center gap-0.5 rounded-[12px] py-1.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[var(--vision-primary)]' : 'text-[var(--vision-text-muted)]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`inline-flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-[var(--vision-primary-soft)]' : ''
                  }`}
                >
                  <Icon name={item.icon} size={20} filled={isActive} />
                </span>
                <span className="truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="More navigation routes"
          className={`vision-focus-ring flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-[12px] py-1.5 text-[11px] font-medium transition-colors ${
            isMoreActive || drawerOpen ? 'text-[var(--vision-primary)]' : 'text-[var(--vision-text-muted)]'
          }`}
        >
          <span
            className={`inline-flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
              isMoreActive || drawerOpen ? 'bg-[var(--vision-primary-soft)]' : ''
            }`}
          >
            <Icon name="more_horiz" size={20} />
          </span>
          <span>More</span>
        </button>
      </nav>
    </>
  )
}
