import { useId, type InputHTMLAttributes } from 'react'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  error?: string
  hint?: string
}

export function Input({ label, error, hint, id, className = '', ...props }: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-[12px] font-semibold text-[var(--vision-text-secondary)]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={`vision-control h-10 w-full px-3.5 text-[14px] disabled:cursor-not-allowed disabled:opacity-50 ${className}`.trim()}
        {...props}
      />
      {error ? (
        <p id={errorId} className="text-[12px] text-[var(--vision-error)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-[12px] text-[var(--vision-text-muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
