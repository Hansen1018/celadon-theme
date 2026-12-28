import { forwardRef, useState, type InputHTMLAttributes, type LabelHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from './utils'

export const inputVariants = cva(
  [
    'w-full rounded-xl border bg-surface text-ink shadow-[inset_0_1px_1px_rgb(24_37_27/0.02)]',
    'transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-muted/70',
    'focus-visible:outline-none focus-visible:border-sage-text/60 focus-visible:ring-4 focus-visible:ring-sage-text/15',
    'disabled:cursor-not-allowed disabled:opacity-50',
  ].join(' '),
  {
    variants: {
      size: {
        default: 'h-10 px-3.5 text-sm',
        lg: 'h-12 px-4 text-[15px]',
      },
      variant: {
        default: 'border-line-strong',
        borderless:
          'h-auto border-transparent bg-transparent px-0 shadow-none focus-visible:border-transparent focus-visible:ring-0',
      },
    },
    defaultVariants: { size: 'default', variant: 'default' },
  },
)

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, size, variant, ...props },
  ref,
) {
  return <input ref={ref} className={cn(inputVariants({ size, variant }), className)} {...props} />
})

/** Password field with a keyboard-accessible visibility toggle. */
export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type'>>(function PasswordInput(
  { className, ...props },
  ref,
) {
  const { t } = useTranslation()
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <Input ref={ref} type={shown ? 'text' : 'password'} className={cn('pr-11', className)} {...props} />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={t(shown ? 'auth.hidePassword' : 'auth.showPassword')}
        aria-pressed={shown}
        className="absolute inset-y-0 right-1 my-auto grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-wash hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {shown ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
      </button>
    </div>
  )
})

export function Label({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('text-[13px] font-medium text-ink', className)} {...props} />
}
