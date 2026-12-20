export type ProgressTone = 'primary' | 'secondary' | 'tertiary' | 'error'

type ProgressBarProps = {
  value: number
  tone?: ProgressTone
  target?: number
  label: string
  heightClass?: string
}

const FILL_CLASSES: Record<ProgressTone, string> = {
  primary: 'bg-[var(--vision-primary)]',
  secondary: 'bg-[var(--vision-secondary)]',
  tertiary: 'bg-[var(--vision-tertiary)]',
  error: 'bg-[var(--vision-error)]',
}

export function ProgressBar({
  value,
  tone = 'primary',
  target,
  label,
  heightClass = 'h-2',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value))
  const clampedTarget = target !== undefined ? Math.max(0, Math.min(100, target)) : undefined

  return (
    <div
      className={`relative w-full overflow-hidden rounded-full bg-[var(--vision-track)] ${heightClass}`}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-[240ms] ease-out ${FILL_CLASSES[tone]}`}
        style={{ width: `${clamped}%` }}
      />
      {clampedTarget !== undefined && (
        <span
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[var(--vision-text)] opacity-80"
          style={{ left: `${clampedTarget}%` }}
          title={`Target ${clampedTarget}%`}
          aria-hidden="true"
        />
      )}
    </div>
  )
}
