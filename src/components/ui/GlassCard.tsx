import type { HTMLAttributes, ReactNode } from 'react'

type GlassCardProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode
  compact?: boolean
  as?: 'section' | 'article' | 'div'
}

export function GlassCard({
  children,
  compact = false,
  as: Component = 'section',
  className = '',
  ...props
}: GlassCardProps) {
  const padding = compact ? 'p-4' : 'p-5 sm:p-6'
  return (
    <Component className={`vision-glass ${padding} ${className}`.trim()} {...props}>
      {children}
    </Component>
  )
}
