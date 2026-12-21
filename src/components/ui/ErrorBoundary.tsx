import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AmbientGlows } from '../layout/AmbientGlows'
import { Button } from './Button'
import { GlassCard } from './GlassCard'
import { Icon } from './Icon'

type ErrorBoundaryProps = {
  children: ReactNode
}

type ErrorBoundaryState = {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('VISION runtime error:', error, info)
  }

  private handleReload = () => {
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="relative flex min-h-dvh items-center justify-center p-6">
        <AmbientGlows />
        <GlassCard className="relative z-10 flex w-full max-w-md flex-col items-center gap-4 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--vision-error-border)] bg-[var(--vision-error-soft)] text-[var(--vision-error)]">
            <Icon name="error_outline" size={26} />
          </span>
          <div>
            <h1
              className="text-[22px] font-bold text-[var(--vision-text)]"
              style={{ fontFamily: 'var(--vision-font-display)' }}
            >
              Something went wrong
            </h1>
            <p className="mt-1.5 text-[13px] leading-6 text-[var(--vision-text-muted)]">
              An unexpected error interrupted this view. Reload the page or return home to continue
              your work. Your saved data is safe.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Button variant="primary" icon="refresh" onClick={this.handleReload}>
              Reload page
            </Button>
            <a
              href="/"
              className="vision-focus-ring inline-flex items-center justify-center gap-2 rounded-full border border-[var(--vision-glass-border)] bg-[var(--vision-glass-row)] px-4 py-2 text-[13px] font-semibold text-[var(--vision-text)] transition-colors hover:bg-[var(--vision-surface-high)]"
            >
              <Icon name="home" size={16} />
              Back to Home
            </a>
          </div>
        </GlassCard>
      </div>
    )
  }
}
