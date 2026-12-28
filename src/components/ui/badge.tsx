import type { HTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from './utils'

export const badgeVariants = cva(
  'inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium leading-none',
  {
    variants: {
      variant: {
        outline: 'border-line bg-surface/80 text-muted',
        accent: 'border-sage/60 bg-sage/25 text-ink',
        solid: 'border-ink bg-ink text-paper',
        warn: 'border-warn-fill/30 bg-warn-fill/10 text-warn',
        danger: 'border-danger/25 bg-danger/10 text-danger',
      },
    },
    defaultVariants: { variant: 'outline' },
  },
)

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
