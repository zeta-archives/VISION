import type { ReactNode } from 'react'
import { Icon } from './Icon'

export type BadgeTone = 'primary' | 'secondary' | 'tertiary' | 'error' | 'neutral'

type BadgeProps = {
  tone?: BadgeTone
  icon?: string
  children: ReactNode
  className?: string
  mono?: boolean
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  primary:
    'bg-[var(--vision-primary-soft)] text-[var(--vision-primary)] border-[var(--vision-primary-border)]',
  secondary:
    'bg-[var(--vision-secondary-soft)] text-[var(--vision-secondary)] border-[var(--vision-secondary-border)]',
  tertiary:
    'bg-[var(--vision-tertiary-soft)] text-[var(--vision-tertiary)] border-[var(--vision-tertiary-border)]',
  error:
    'bg-[var(--vision-error-soft)] text-[var(--vision-error)] border-[var(--vision-error-border)]',
  neutral:
    'bg-[var(--vision-glass-row)] text-[var(--vision-text-secondary)] border-[var(--vision-glass-border-subtle)]',
}

export function Badge({
  tone = 'neutral',
  icon,
  children,
  className = '',
  mono = false,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap ${mono ? 'vision-tabular' : ''} ${TONE_CLASSES[tone]} ${className}`.trim()}
    >
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  )
}
