import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  subtitle?: string
  actions?: ReactNode
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[var(--vision-text)] sm:text-[34px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-[13px] leading-5 text-[var(--vision-text-secondary)] sm:text-[14px]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0 sm:justify-end">
          {actions}
        </div>
      )}
    </div>
  )
}
