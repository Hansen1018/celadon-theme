import type { ReactNode } from 'react'
import { cn } from './utils'

export interface DescriptionItem {
  key?: string
  label: ReactNode
  children: ReactNode
}

/** A quiet two-column definition list for node system / network / billing facts. */
export function Descriptions({ items, className }: { items: DescriptionItem[]; className?: string }) {
  const visible = items.filter((item) => item.children !== '' && item.children !== null && item.children !== undefined)
  if (!visible.length) return null
  return (
    <dl className={cn('divide-y divide-line/60 rounded-xl border border-line/70 bg-surface/50', className)}>
      {visible.map((item, index) => (
        <div
          key={item.key ?? index}
          className="grid min-w-0 grid-cols-[108px_minmax(0,1fr)] items-baseline gap-x-3 px-3.5 py-2.5 text-[13px] leading-relaxed"
        >
          <dt className="text-muted">{item.label}</dt>
          <dd className="min-w-0 text-ink">{item.children}</dd>
        </div>
      ))}
    </dl>
  )
}
