import type { ReactNode } from 'react'
import { cn } from './utils'

export function Statistic({
  title,
  value,
  className,
  titleClassName,
  valueClassName,
}: {
  title: ReactNode
  value: ReactNode
  className?: string
  titleClassName?: string
  valueClassName?: string
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <div className={cn('text-[11.5px] font-medium tracking-[0.02em] text-muted', titleClassName)}>{title}</div>
      <div className={cn('num mt-2 text-[26px] leading-none font-light tracking-[-0.03em] text-ink', valueClassName)}>
        {value}
      </div>
    </div>
  )
}
