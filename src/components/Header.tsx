import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, ExternalLink, Monitor, Moon, RefreshCw, Search, Sun } from 'lucide-react'
import { adapter, refresh, useStore } from '@/app/store'
import { Link } from '@/app/router'
import { openDialog } from '@/app/ui'
import { setAppearance, useAppearance } from '@/app/prefs'
import { LOCALES, setLocale, type Locale } from '@/i18n'
import type { Appearance } from '@/core/settings'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Segmented } from '@/components/ui/segmented'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/components/ui/utils'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

function isTyping(el: EventTarget | null) {
  const node = el as HTMLElement | null
  return !!node && (node.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName))
}

const APPEARANCE_ICON = { light: Sun, dark: Moon, system: Monitor } as const

function PrefsMenu() {
  const { t, i18n } = useTranslation()
  const appearance = useAppearance()
  const [open, setOpen] = useState(false)
  const Icon = APPEARANCE_ICON[appearance]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`${t('prefs.appearance')} · ${t('prefs.language')}`}>
          <Icon className="size-[18px]" strokeWidth={1.7} aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[264px] p-3">
        <p className="eyebrow px-1 pb-2">{t('prefs.appearance')}</p>
        <Segmented
          block
          ariaLabel={t('prefs.appearance')}
          value={appearance}
          onChange={(mode) => setAppearance(mode as Appearance)}
          options={[
            { value: 'light', label: t('prefs.light') },
            { value: 'dark', label: t('prefs.dark') },
            { value: 'system', label: t('prefs.system') },
          ]}
        />
        <div className="my-3 h-px bg-line" />
        <p className="eyebrow px-1 pb-1.5">{t('prefs.language')}</p>
        <div className="flex flex-col gap-0.5">
          {LOCALES.map((l) => {
            const active = i18n.language === l.code
            return (
              <button
                key={l.code}
                type="button"
                lang={l.code}
                onClick={() => {
                  setLocale(l.code as Locale)
                  setOpen(false)
                }}
                className={cn(
                  'flex h-9 items-center justify-between rounded-lg px-2.5 text-left text-[13px] transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active ? 'bg-wash/70 font-medium text-ink' : 'text-muted hover:bg-wash/60 hover:text-ink',
                )}
              >
                <span>{l.label}</span>
                {active && <Check className="size-3.5" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function Header() {
  const { t } = useTranslation()
  const site = useStore((s) => s.site)
  const settings = useStore((s) => s.settings)
  const session = useStore((s) => s.session)
  const refreshing = useStore((s) => s.refreshing)
  const ready = useStore((s) => s.phase === 'ready')
  const title = settings.siteTitle || site?.name || ''

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !isTyping(e.target))) {
        e.preventDefault()
        openDialog('search')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <header className="sticky top-0 z-30 border-b border-line/75 bg-paper/75 backdrop-blur-xl supports-[backdrop-filter]:bg-paper/65">
      <div className="wrap flex h-16 items-center gap-1.5 sm:gap-2">
        <Link
          href="/"
          className="mr-auto flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        >
          <span
            className="grid size-7 shrink-0 place-items-center rounded-[9px] border border-sage/70 bg-sage/35 text-sage-text shadow-[inset_0_1px_0_rgb(255_255_255/0.45)]"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="7.5" opacity="0.45" />
              <circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span className="truncate text-[18px] font-[500] tracking-[-0.025em]">{title}</span>
        </Link>

        <span className="hidden md:inline-flex">
          <Button
            variant="ghost"
            className="header-search gap-2.5 px-3 font-normal"
            aria-label={t('toolbar.search')}
            onClick={() => openDialog('search')}
          >
            <Search className="size-[15px]" strokeWidth={1.8} aria-hidden="true" />
            <span>{t('toolbar.search')}</span>
            <kbd className="ml-3 rounded-md border border-line bg-surface/70 px-1.5 py-0.5 font-mono text-[10.5px] leading-none text-muted">
              {isMac ? '⌘K' : 'Ctrl K'}
            </kbd>
          </Button>
        </span>
        <span className="md:hidden">
          <Button variant="ghost" size="icon" aria-label={t('toolbar.search')} onClick={() => openDialog('search')}>
            <Search className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
          </Button>
        </span>

        {ready && (
          <Tooltip content={t('node.refresh')}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('node.refresh')}
              aria-busy={refreshing}
              onClick={refresh}
            >
              <RefreshCw className={cn('size-[17px]', refreshing && 'animate-spin')} strokeWidth={1.7} aria-hidden="true" />
            </Button>
          </Tooltip>
        )}

        <PrefsMenu />

        {session.loggedIn ? (
          <Button className="ml-0.5" variant="outline" href={adapter.adminUrl} target="_blank" rel="noreferrer">
            {t('auth.dashboard')}
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </Button>
        ) : (
          !settings.hideAdminEntry && (
            <Button className="ml-0.5" variant="outline" onClick={() => openDialog('login')}>
              {t('auth.signIn')}
            </Button>
          )
        )}
      </div>
    </header>
  )
}
