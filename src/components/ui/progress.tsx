import { cn } from './utils'

/**
 * A usage/progress bar. With `steps` it renders one block per core (or a fixed scale);
 * each block fills proportionally so the final block can be partially filled.
 */
export function Progress({
  value,
  steps,
  className,
  barColor = 'var(--good)',
  ariaLabel,
}: {
  value: number
  steps?: number
  className?: string
  barColor?: string
  ariaLabel?: string
}) {
  const pct = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0))
  const shared = {
    role: 'progressbar',
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': Math.round(pct),
    'aria-label': ariaLabel,
  }

  if (steps && steps > 0) {
    const stepPct = 100 / steps
    return (
      <div className={cn('flex h-1.5 w-full items-center gap-[3px]', className)} {...shared}>
        {Array.from({ length: steps }, (_, i) => {
          const fill = Math.min(1, Math.max(0, (pct - i * stepPct) / stepPct))
          return (
            <span key={i} className="h-full min-w-[2px] flex-1 overflow-hidden rounded-full bg-wash">
              <span
                className="block h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out-soft)]"
                style={{ width: `${fill * 100}%`, background: barColor }}
              />
            </span>
          )
        })}
      </div>
    )
  }

  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-wash', className)} {...shared}>
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-[var(--ease-out-soft)]"
        style={{ width: `${pct}%`, background: barColor }}
      />
    </div>
  )
}
