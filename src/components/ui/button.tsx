import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type Ref } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { cn } from './utils'

export const buttonVariants = cva(
  [
    'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium',
    'transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-150 ease-[var(--ease-out-soft)]',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-paper',
    'disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45',
    'active:translate-y-px',
  ].join(' '),
  {
    variants: {
      variant: {
        primary: 'bg-ink text-paper shadow-[0_1px_2px_rgb(0_0_0/0.14)] hover:bg-ink/90',
        outline:
          'border border-line-strong bg-surface text-ink shadow-[0_1px_2px_rgb(24_37_27/0.04)] hover:border-ink/25 hover:bg-wash/60',
        secondary: 'bg-wash text-ink hover:bg-wash/70',
        ghost: 'text-muted hover:bg-wash hover:text-ink',
        link: 'h-auto rounded-md px-0 text-sage-text underline-offset-4 hover:underline',
        destructive: 'bg-danger text-white hover:bg-danger/90',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        default: 'h-9 px-4 text-[13px]',
        lg: 'h-12 px-5 text-sm',
        icon: 'size-9 p-0',
        'icon-sm': 'size-8 p-0',
        'icon-lg': 'size-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'outline',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'disabled'>,
    VariantProps<typeof buttonVariants> {
  disabled?: boolean
  loading?: boolean
  href?: string
  target?: string
  rel?: string
}

/** Pill-shaped button in the Celadon paper-and-ink language. Renders an anchor with `href`. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, loading, disabled, children, href, ...props },
  ref,
) {
  const classes = cn(buttonVariants({ variant, size }), className)
  const content = (
    <>
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {children}
    </>
  )

  if (href) {
    const anchorProps = props as unknown as AnchorHTMLAttributes<HTMLAnchorElement>
    return (
      <a ref={ref as unknown as Ref<HTMLAnchorElement>} href={href} className={classes} {...anchorProps}>
        {content}
      </a>
    )
  }

  return (
    <button
      ref={ref}
      type={props.type ?? 'button'}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {content}
    </button>
  )
})
