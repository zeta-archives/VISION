type IconProps = {
  name: string
  className?: string
  filled?: boolean
  size?: number
  label?: string
}

export function Icon({ name, className = '', filled = false, size = 20, label }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined shrink-0 ${filled ? 'material-symbols-filled' : ''} ${className}`.trim()}
      style={{ fontSize: `${size}px`, width: `${size}px`, height: `${size}px` }}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    >
      {name}
    </span>
  )
}
