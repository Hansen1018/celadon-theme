import type { ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { cn } from './utils'

type Tone = 'info' | 'success' | 'warning' | 'error'

const TONE: Record<Tone, { className: string; icon: ReactNode }> = {
  info: {
    className: 'border-sage-text/25 bg-sage/20 text-ink',
    icon: <Info className="size-4 text-sage-text" aria-hidden="true" />,
  },
  success: {
    className: 'border-good/25 bg-good/10 text-ink',
    icon: <CircleCheck className="size-4 text-good" aria-hidden="true" />,
  },
  warning: {
    className: 'border-warn-fill/30 bg-warn-fill/10 text-ink',
    icon: <TriangleAlert className="size-4 text-warn" aria-hidden="true" />,
  },
  error: {
    className: 'border-danger/25 bg-danger/10 text-danger',
    icon: <CircleAlert className="size-4 shrink-0" aria-hidden="true" />,
  },
}

export function Alert({
  tone = 'info',
  children,
  className,
  role,
}: {
  tone?: Tone
  children: ReactNode
  className?: string
  role?: string
}) {
  const config = TONE[tone]
  return (
    <div
      role={role ?? (tone === 'error' ? 'alert' : 'status')}
      className={cn('flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px] leading-snug', config.className, className)}
    >
      <span className="mt-px shrink-0">{config.icon}</span>
      <span className="min-w-0">{children}</span>
    </div>
  )
}
