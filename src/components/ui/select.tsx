import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { filterOptions } from './navigation'
import { cn } from './utils'

export interface SelectOption {
  value: string
  label: string
  title?: string
  disabled?: boolean
}

const triggerClass =
  'flex h-9 w-full items-center gap-2 rounded-xl border border-line-strong bg-surface px-3 text-left text-[13px] text-ink shadow-[0_1px_2px_rgb(24_37_27/0.04)] transition-[border-color,box-shadow,background-color] duration-150 hover:border-ink/20 hover:bg-wash/30 focus-visible:outline-none focus-visible:border-sage-text/60 focus-visible:ring-4 focus-visible:ring-sage-text/15 data-[state=open]:border-sage-text/60 data-[state=open]:ring-4 data-[state=open]:ring-sage-text/15'

const contentClass =
  'ui-popover-content z-[70] overflow-hidden rounded-xl border border-line bg-surface p-1.5 text-ink shadow-pop outline-none'

function optionId(prefix: string, value: string, index: number) {
  return `${prefix}-opt-${index}-${value.replace(/[^a-zA-Z0-9_-]/g, '')}`
}

/**
 * A searchable single select built on Radix Popover. Keyboard support: ArrowUp/Down,
 * Home/End, Enter, Escape; type-to-filter when `searchable` is set.
 */
export function Select({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder,
  searchable = false,
  searchPlaceholder,
  renderValue,
  className,
}: {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  ariaLabel?: string
  placeholder?: string
  searchable?: boolean
  searchPlaceholder?: string
  renderValue?: (selected: SelectOption | undefined) => ReactNode
  className?: string
}) {
  const { t } = useTranslation()
  const id = useId().replace(/:/g, '')
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const selected = options.find((option) => option.value === value)
  const filtered = useMemo(() => filterOptions(options, query), [options, query])

  useEffect(() => {
    if (!open) setQuery('')
  }, [open])

  useEffect(() => {
    if (!open || active < 0 || active >= filtered.length) return
    document.getElementById(optionId(id, filtered[active].value, active))?.scrollIntoView({ block: 'nearest' })
  }, [active, filtered, id, open])

  const resetActive = () => {
    const index = options.findIndex((option) => option.value === value)
    setActive(index >= 0 ? index : 0)
  }

  const choose = (option: SelectOption | undefined) => {
    if (!option || option.disabled) return
    onChange(option.value)
    setOpen(false)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (!filtered.length) {
      if (event.key === 'Escape') setOpen(false)
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((current) => (current + 1) % filtered.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((current) => (current - 1 + filtered.length) % filtered.length)
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActive(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActive(filtered.length - 1)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose(filtered[Math.min(active, filtered.length - 1)])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
    }
  }

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) resetActive()
      }}
    >
      <PopoverPrimitive.Trigger asChild>
        <button type="button" aria-label={ariaLabel} className={cn(triggerClass, className)}>
          <span className="min-w-0 flex-1 truncate">
            {renderValue ? (
              renderValue(selected)
            ) : selected ? (
              selected.label
            ) : (
              <span className="text-muted">{placeholder}</span>
            )}
          </span>
          <ChevronDown
            className={cn('size-4 shrink-0 text-muted transition-transform duration-150', open && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          ref={contentRef}
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className={cn(contentClass, 'w-[var(--radix-popover-trigger-width)] min-w-[220px]')}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            if (searchable) inputRef.current?.focus()
            else listRef.current?.focus()
          }}
        >
          {searchable && (
            <div className="mb-1 flex items-center gap-2 border-b border-line/70 px-2 pb-2">
              <Search className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setActive(0)
                }}
                placeholder={searchPlaceholder ?? placeholder}
                aria-label={ariaLabel}
                aria-controls={`${id}-listbox`}
                aria-activedescendant={filtered[active] ? optionId(id, filtered[active].value, active) : undefined}
                className="h-7 min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-muted/70"
              />
            </div>
          )}
          <div
            ref={listRef}
            id={`${id}-listbox`}
            role="listbox"
            aria-label={ariaLabel}
            tabIndex={-1}
            aria-activedescendant={!searchable && filtered[active] ? optionId(id, filtered[active].value, active) : undefined}
            onKeyDown={onKeyDown}
            className="max-h-[280px] overflow-y-auto outline-none"
          >
            {filtered.map((option, index) => {
              const isSelected = option.value === value
              return (
                <button
                  key={option.value}
                  id={optionId(id, option.value, index)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  disabled={option.disabled}
                  tabIndex={-1}
                  title={option.title}
                  onMouseMove={() => setActive(index)}
                  onClick={() => choose(option)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors',
                    'disabled:pointer-events-none disabled:opacity-40',
                    index === active ? 'bg-wash' : '',
                    isSelected ? 'font-medium text-ink' : 'text-ink',
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {isSelected && <Check className="size-3.5 shrink-0" aria-hidden="true" />}
                </button>
              )
            })}
            {filtered.length === 0 && (
              <p className="px-3 py-8 text-center text-[12px] text-muted">{t('toolbar.noResults')}</p>
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

/** A multi-select filter with responsive selected summary and an inline clear button. */
export function MultiSelect({
  values,
  options,
  onChange,
  ariaLabel,
  placeholder,
  clearLabel,
  className,
}: {
  values: string[]
  options: SelectOption[]
  onChange: (values: string[]) => void
  ariaLabel?: string
  placeholder?: string
  clearLabel?: string
  className?: string
}) {
  const id = useId().replace(/:/g, '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const contentRef = useRef<HTMLDivElement>(null)

  const selected = useMemo(
    () => values.map((value) => options.find((option) => option.value === value)).filter((item): item is SelectOption => Boolean(item)),
    [options, values],
  )

  useEffect(() => {
    if (!open || active < 0 || active >= options.length) return
    document.getElementById(optionId(id, options[active].value, active))?.scrollIntoView({ block: 'nearest' })
  }, [active, id, open, options])

  const toggle = (option: SelectOption) => {
    if (option.disabled) return
    if (values.includes(option.value)) onChange(values.filter((value) => value !== option.value))
    else onChange([...values, option.value])
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (!open || !options.length) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((current) => (current + 1) % options.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((current) => (current - 1 + options.length) % options.length)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      toggle(options[Math.min(active, options.length - 1)])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
    }
  }

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setActive(0)
      }}
    >
      <PopoverPrimitive.Trigger asChild>
        <div
          role="combobox"
          tabIndex={0}
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-haspopup="listbox"
          onKeyDown={(event) => {
            if (!open && (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown')) {
              event.preventDefault()
              setOpen(true)
            }
          }}
          className={cn(triggerClass, 'cursor-pointer select-none', className)}
        >
          <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate">
            {selected.length === 0 ? (
              <span className="truncate text-muted">{placeholder}</span>
            ) : (
              <>
                <span className="min-w-0 truncate">{selected[0].label}</span>
                {selected.length > 1 && (
                  <span className="num shrink-0 rounded-md bg-wash px-1.5 py-0.5 text-[10.5px] font-medium text-muted">
                    +{selected.length - 1}
                  </span>
                )}
              </>
            )}
          </span>
          {selected.length > 0 && (
            <button
              type="button"
              aria-label={clearLabel}
              onClick={(event) => {
                event.stopPropagation()
                onChange([])
              }}
              onKeyDown={(event) => event.stopPropagation()}
              className="grid size-6 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-wash hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
          <ChevronDown
            className={cn('size-4 shrink-0 text-muted transition-transform duration-150', open && 'rotate-180')}
            aria-hidden="true"
          />
        </div>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className={cn(contentClass, 'w-[var(--radix-popover-trigger-width)] min-w-[220px]')}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            contentRef.current?.focus()
          }}
        >
          <div
            ref={contentRef}
            id={`${id}-listbox`}
            role="listbox"
            aria-label={ariaLabel}
            aria-multiselectable="true"
            tabIndex={-1}
            aria-activedescendant={options[active] ? optionId(id, options[active].value, active) : undefined}
            onKeyDown={onKeyDown}
            className="max-h-[280px] overflow-y-auto outline-none"
          >
            {options.map((option, index) => {
              const checked = values.includes(option.value)
              return (
                <button
                  key={option.value}
                  id={optionId(id, option.value, index)}
                  type="button"
                  role="option"
                  aria-selected={checked}
                  aria-disabled={option.disabled || undefined}
                  disabled={option.disabled}
                  tabIndex={-1}
                  onMouseMove={() => setActive(index)}
                  onClick={() => toggle(option)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors disabled:pointer-events-none disabled:opacity-40',
                    index === active ? 'bg-wash' : '',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-4 shrink-0 place-items-center rounded-[5px] border transition-colors',
                      checked ? 'border-ink bg-ink text-paper' : 'border-line-strong bg-surface',
                    )}
                    aria-hidden="true"
                  >
                    {checked && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                </button>
              )
            })}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
