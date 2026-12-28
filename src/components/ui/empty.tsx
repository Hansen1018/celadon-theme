import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'
import { cn } from './utils'

export function Empty({
  description,
  className,
  compact = false,
  icon,
}: {
  description: ReactNode
  className?: string
  compact?: boolean
  icon?: ReactNode
}) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line px-6 text-center text-[13px] text-muted',
        compact ? 'py-8' : 'py-16',
        className,
      )}
    >
      <span
        className={cn(
          'grid place-items-center rounded-full border border-line bg-wash text-muted',
          compact ? 'size-9' : 'size-12',
        )}
        aria-hidden="true"
      >
        {icon ?? <Inbox className={compact ? 'size-4' : 'size-5'} strokeWidth={1.6} />}
      </span>
      <p className="max-w-[44ch] leading-relaxed">{description}</p>
    </div>
  )
}
