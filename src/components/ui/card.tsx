import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from './utils'

export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function Card(
  { className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn('rounded-2xl border border-line bg-surface text-ink shadow-card', className)}
      {...props}
    />
  )
})
