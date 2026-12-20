import { useId, type ReactNode, type SelectHTMLAttributes } from 'react'

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string
  error?: string
  children: ReactNode
}

export function Select({ label, error, id, className = '', children, ...props }: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const errorId = `${selectId}-error`

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-[12px] font-semibold text-[var(--vision-text-secondary)]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`vision-control h-10 w-full cursor-pointer px-3 text-[14px] disabled:cursor-not-allowed disabled:opacity-50 ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="text-[12px] text-[var(--vision-error)]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
