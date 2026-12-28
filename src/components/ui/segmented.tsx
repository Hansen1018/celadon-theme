import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { enabledIndex } from './navigation'
import { cn } from './utils'

export interface SegmentedOption<T extends string | number> {
  value: T
  label: ReactNode
  ariaLabel?: string
  title?: string
  disabled?: boolean
}

/**
 * A pill-shaped radio group. Arrow keys move between enabled options and select them,
 * mirroring the WAI-ARIA radio group pattern while keeping the compact segmented look.
 */
export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  block = false,
  className,
}: {
  value: T
  options: SegmentedOption<T>[]
  onChange: (value: T) => void
  ariaLabel?: string
  block?: boolean
  className?: string
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const selectedIndex = options.findIndex((option) => option.value === value)
  const initial = selectedIndex >= 0 ? selectedIndex : options.findIndex((option) => !option.disabled)

  const selectEnabled = (start: number, direction: 1 | -1) => {
    const index = enabledIndex(options, start, direction)
    if (index < 0) return
    refs.current[index]?.focus()
    onChange(options[index].value)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, current: number) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      selectEnabled(current + 1, 1)
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      selectEnabled(current - 1, -1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      selectEnabled(0, 1)
    } else if (event.key === 'End') {
      event.preventDefault()
      selectEnabled(options.length - 1, -1)
    }
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'segmented inline-flex shrink-0 items-center gap-0.5 rounded-full border border-line/70 bg-wash p-0.5',
        block && 'flex w-full',
        className,
      )}
    >
      {options.map((option, index) => {
        const selected = option.value === value
        return (
          <button
            key={String(option.value)}
            ref={(node) => {
              refs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            title={option.title}
            disabled={option.disabled}
            tabIndex={selected ? 0 : selectedIndex < 0 && index === initial ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'inline-flex h-8 min-w-8 items-center justify-center rounded-full px-3 text-[12.5px] font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-paper',
              'disabled:pointer-events-none disabled:opacity-40',
              block && 'flex-1',
              selected
                ? 'bg-ink text-paper shadow-[0_1px_2px_rgb(0_0_0/0.18)]'
                : 'text-muted hover:text-ink',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
