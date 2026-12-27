import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Popover, Segmented, Tooltip } from 'antd'
import {
  CheckOutlined,
  DesktopOutlined,
  ExportOutlined,
  MoonOutlined,
  ReloadOutlined,
  SearchOutlined,
  SunOutlined,
} from '@ant-design/icons'
import { adapter, refresh, useStore } from '@/app/store'
import { Link } from '@/app/router'
import { openDialog } from '@/app/ui'
import { setAppearance, useAppearance } from '@/app/prefs'
import { LOCALES, setLocale, type Locale } from '@/i18n'
import type { Appearance } from '@/core/settings'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

function isTyping(el: EventTarget | null) {
  const node = el as HTMLElement | null
  return !!node && (node.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName))
}

const APPEARANCE_ICON = { light: <SunOutlined />, dark: <MoonOutlined />, system: <DesktopOutlined /> } as const

function PrefsMenu() {
  const { t, i18n } = useTranslation()
  const appearance = useAppearance()
  const [open, setOpen] = useState(false)

  const panel = (
    <div className="w-[248px] p-1">
      <p className="eyebrow px-2 pt-1 pb-2">{t('prefs.appearance')}</p>
      <Segmented
        block
        value={appearance}
        onChange={(mode) => setAppearance(mode as Appearance)}
        options={[
          { value: 'light', label: t('prefs.light') },
          { value: 'dark', label: t('prefs.dark') },
          { value: 'system', label: t('prefs.system') },
        ]}
      />
      <div className="my-2 h-px bg-line" />
      <p className="eyebrow px-2 pt-1 pb-1">{t('prefs.language')}</p>
      <div className="flex flex-col">
        {LOCALES.map((l) => (
          <Button
            key={l.code}
            type="text"
            block
            lang={l.code}
            className="justify-between"
            onClick={() => {
              setLocale(l.code as Locale)
              setOpen(false)
            }}
          >
            <span>{l.label}</span>
            {i18n.language === l.code && <CheckOutlined />}
          </Button>
        ))}
      </div>
    </div>
  )

  return (
    <Popover content={panel} trigger="click" placement="bottomRight" open={open} onOpenChange={setOpen}>
      <Button
        type="text"
        shape="circle"
        size="large"
        icon={APPEARANCE_ICON[appearance]}
        aria-label={`${t('prefs.appearance')} · ${t('prefs.language')}`}
      />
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
    <header className="sticky top-0 z-30 border-b border-line bg-paper/80 backdrop-blur-md">
      <div className="wrap flex h-16 items-center gap-2">
        <Link href="/" className="mr-auto min-w-0 truncate rounded-md text-[19px] font-[450] tracking-[-0.02em]">
          {title}
        </Link>

        <span className="hidden md:inline-flex">
          <Button type="text" className="header-search h-9" icon={<SearchOutlined />} onClick={() => openDialog('search')}>
            <span>{t('toolbar.search')}</span>
            <kbd className="ml-4 rounded-[6px] border border-line px-1.5 py-0.5 font-mono text-[11px] leading-none">
              {isMac ? '⌘K' : 'Ctrl K'}
            </kbd>
          </Button>
        </span>
        <span className="md:hidden">
          <Button type="text" shape="circle" icon={<SearchOutlined />} aria-label={t('toolbar.search')} onClick={() => openDialog('search')} />
        </span>

        {ready && (
          <Tooltip title={t('node.refresh')}>
            <Button
              type="text"
              shape="circle"
              icon={<ReloadOutlined spin={refreshing} />}
              aria-label={t('node.refresh')}
              aria-busy={refreshing}
              onClick={refresh}
            />
          </Tooltip>
        )}

        <PrefsMenu />

        {session.loggedIn ? (
          <Button className="ml-1" shape="round" href={adapter.adminUrl} target="_blank" rel="noreferrer" icon={<ExportOutlined />}>
            {t('auth.dashboard')}
          </Button>
        ) : (
          !settings.hideAdminEntry && (
            <Button className="ml-1" shape="round" onClick={() => openDialog('login')}>
              {t('auth.signIn')}
            </Button>
          )
        )}
      </div>
    </header>
  )
}
