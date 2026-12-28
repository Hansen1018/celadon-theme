import { cn } from './utils'

/** A single shimmering placeholder block. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />
}

/** Title + paragraph placeholder used by cards and loading states. */
export function SkeletonText({
  lines = 3,
  title = true,
  titleWidth = 140,
  className,
}: {
  lines?: number
  title?: boolean
  titleWidth?: number | string
  className?: string
}) {
  return (
    <div className={cn('space-y-2.5', className)} aria-hidden="true">
      {title && <div className="skeleton h-4 rounded-full" style={{ width: titleWidth }} />}
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className={cn('skeleton h-3 rounded-full', i === lines - 1 && lines > 1 ? 'w-[72%]' : 'w-full')}
        />
      ))}
    </div>
  )
}
