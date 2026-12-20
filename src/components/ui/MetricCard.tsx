import { GlassCard } from './GlassCard'
import { Icon } from './Icon'

export type MetricAccent = 'primary' | 'secondary' | 'tertiary' | 'error' | 'neutral'

type MetricCardProps = {
  label: string
  icon: string
  value: string
  supporting: string
  accent?: MetricAccent
}

const ACCENT_STYLES: Record<MetricAccent, { iconBg: string; iconColor: string; valueColor: string; border: string }> = {
  primary: {
    iconBg: 'bg-[var(--vision-primary-soft)]',
    iconColor: 'text-[var(--vision-primary)]',
    valueColor: 'text-[var(--vision-primary)]',
    border: 'border-[var(--vision-primary-border)]',
  },
  secondary: {
    iconBg: 'bg-[var(--vision-secondary-soft)]',
    iconColor: 'text-[var(--vision-secondary)]',
    valueColor: 'text-[var(--vision-secondary)]',
    border: 'border-[var(--vision-secondary-border)]',
  },
  tertiary: {
    iconBg: 'bg-[var(--vision-tertiary-soft)]',
    iconColor: 'text-[var(--vision-tertiary)]',
    valueColor: 'text-[var(--vision-tertiary)]',
    border: 'border-[var(--vision-tertiary-border)]',
  },
  error: {
    iconBg: 'bg-[var(--vision-error-soft)]',
    iconColor: 'text-[var(--vision-error)]',
    valueColor: 'text-[var(--vision-error)]',
    border: 'border-[var(--vision-error-border)]',
  },
  neutral: {
    iconBg: 'bg-[var(--vision-glass-row)]',
    iconColor: 'text-[var(--vision-text-secondary)]',
    valueColor: 'text-[var(--vision-text)]',
    border: 'border-[var(--vision-glass-border-subtle)]',
  },
}

export function MetricCard({
  label,
  icon,
  value,
  supporting,
  accent = 'neutral',
}: MetricCardProps) {
  const styles = ACCENT_STYLES[accent]
  return (
    <GlassCard compact className="flex h-full flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium tracking-[0.02em] text-[var(--vision-text-secondary)]">
          {label}
        </span>
        <span
          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${styles.iconBg} ${styles.iconColor} ${styles.border}`}
        >
          <Icon name={icon} size={18} />
        </span>
      </div>
      <div>
        <div
          className={`vision-tabular text-[26px] font-bold leading-tight tracking-tight sm:text-[28px] ${styles.valueColor}`}
          style={{ fontFamily: 'var(--vision-font-display)' }}
        >
          {value}
        </div>
        <p className="mt-1 text-[12px] leading-snug text-[var(--vision-text-muted)]">{supporting}</p>
      </div>
    </GlassCard>
  )
}
