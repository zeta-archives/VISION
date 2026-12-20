import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Icon } from './Icon'

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'destructive'
export type ButtonSize = 'sm' | 'md'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: string
  children?: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--vision-primary)] text-[var(--vision-on-primary)] border border-transparent hover:brightness-105 active:scale-[0.98]',
  secondary:
    'bg-[var(--vision-glass-row)] text-[var(--vision-text)] border border-[var(--vision-glass-border)] hover:bg-[var(--vision-glass-row-hover)] active:scale-[0.98]',
  quiet:
    'bg-transparent text-[var(--vision-text-secondary)] border border-transparent hover:bg-[var(--vision-glass-row-hover)] hover:text-[var(--vision-text)] active:scale-[0.98]',
  destructive:
    'bg-[var(--vision-error-soft)] text-[var(--vision-error)] border border-[var(--vision-error-border)] hover:bg-[var(--vision-error-container)] hover:text-[var(--vision-on-error)] active:scale-[0.98]',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[12px] gap-1.5',
  md: 'h-10 px-4 text-[13px] gap-2',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`vision-focus-ring inline-flex cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap transition-[background-color,color,border-color,transform,filter] duration-[180ms] ease-out disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim()}
      {...props}
    >
      {icon && <Icon name={icon} size={size === 'sm' ? 15 : 18} />}
      {children}
    </button>
  )
}
