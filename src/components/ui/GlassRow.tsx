import type { HTMLAttributes, ReactNode } from 'react'

type GlassRowProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode
  interactive?: boolean
}

export function GlassRow({
  children,
  interactive = false,
  className = '',
  ...props
}: GlassRowProps) {
  return (
    <div
      className={`vision-glass-row px-3.5 py-3 ${interactive ? 'vision-glass-row-interactive' : ''} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  )
}
