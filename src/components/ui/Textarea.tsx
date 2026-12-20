import { useId, type TextareaHTMLAttributes } from 'react'

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
  error?: string
}

export function Textarea({ label, error, id, className = '', rows = 3, ...props }: TextareaProps) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const errorId = `${textareaId}-error`

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={textareaId} className="text-[12px] font-semibold text-[var(--vision-text-secondary)]">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`vision-control w-full resize-y px-3.5 py-2.5 text-[14px] disabled:cursor-not-allowed disabled:opacity-50 ${className}`.trim()}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-[12px] text-[var(--vision-error)]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
