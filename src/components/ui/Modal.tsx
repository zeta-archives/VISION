import { useEffect, useId, type ReactNode } from 'react'
import { Button } from './Button'

type ModalProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  maxWidthClass?: string
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidthClass = 'sm:max-w-lg',
}: ModalProps) {
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
    >
      <div
        className="fixed inset-0 bg-[var(--vision-backdrop-overlay)] backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`vision-glass-modal vision-enter relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[24px] sm:max-h-[86dvh] sm:rounded-[22px] ${maxWidthClass}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--vision-glass-border-subtle)] px-5 py-4 sm:px-6">
          <div>
            <h2
              id={titleId}
              className="text-[18px] font-bold leading-6 text-[var(--vision-text)]"
            >
              {title}
            </h2>
            {description && (
              <p
                id={descriptionId}
                className="mt-1 text-[13px] leading-5 text-[var(--vision-text-muted)]"
              >
                {description}
              </p>
            )}
          </div>
          <Button
            variant="quiet"
            size="sm"
            icon="close"
            onClick={onClose}
            aria-label="Close dialog"
            className="h-9 w-9 shrink-0 p-0"
          />
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--vision-glass-border-subtle)] px-5 py-3.5 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
