import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Result, Skeleton } from 'antd'
import { adapter, start, useStore } from './store'
import { usePathname } from './router'
import { setDefaultAppearance } from './prefs'
import { resolveLocale, setLocale } from '@/i18n'
import { ThemeProvider } from './theme'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { SearchDialog } from '@/components/SearchDialog'
import { LoginDialog } from '@/components/LoginDialog'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { HomePage } from '@/pages/HomePage'
import { NodePage } from '@/pages/NodePage'

function Loading({ node }: { node: string | null }) {
  const { t } = useTranslation()
  return (
    <div className="wrap pt-10 md:pt-16" aria-busy="true">
      <p className="sr-only">{t('status.connecting')}</p>
      <Skeleton active title={{ width: 180 }} paragraph={false} />
      {node && <Skeleton.Input active block style={{ height: 56, marginTop: 24 }} />}
      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: node ? 6 : 8 }, (_, i) => (
          <div key={i} className="card p-5">
            <Skeleton active paragraph={{ rows: 3 }} />
          </div>
        ))}
      </div>
    </div>
  )
}

function LoadError() {
  const { t } = useTranslation()
  return (
    <div className="wrap pt-16">
      <Result
        status="warning"
        title={t('app.loadError')}
        subTitle={t('app.loadErrorHint')}
        extra={
          <Button type="primary" onClick={() => start()}>
            {t('app.retry')}
          </Button>
        }
      />
    </div>
  )
}

function AppInner() {
  const { t } = useTranslation()
  const phase = useStore((s) => s.phase)
  const site = useStore((s) => s.site)
  const settings = useStore((s) => s.settings)
  const pathname = usePathname()
  const nodeId = adapter.matchNodePath(pathname)

  useEffect(() => {
    start()
  }, [])

  useEffect(() => {
    setDefaultAppearance(settings.defaultAppearance)
  }, [settings.defaultAppearance])

  useEffect(() => {
    if (!site) return
    const preferred = settings.defaultLanguage !== 'auto' ? settings.defaultLanguage : site.language
    setLocale(resolveLocale(preferred), false)
  }, [site, settings.defaultLanguage])

  useEffect(() => {
    if (!nodeId) document.title = settings.siteTitle || site?.name || document.title
  }, [nodeId, site, settings.siteTitle])

  return (
    <>
      <a
        href="#main"
        className="fixed top-2 left-4 z-50 -translate-y-20 rounded-full bg-ink px-4 py-2 text-[13px] text-paper focus:translate-y-0"
      >
        {t('app.skip')}
      </a>
      <Header />
      <main id="main" className="min-h-[60dvh]">
        <ErrorBoundary resetKey={pathname} fallback={<LoadError />}>
          {phase === 'loading' ? (
            <Loading node={nodeId} />
          ) : phase === 'error' ? (
            <LoadError />
          ) : nodeId ? (
            <NodePage id={nodeId} />
          ) : (
            <HomePage />
          )}
        </ErrorBoundary>
      </main>
      <Footer />
      <SearchDialog />
      <LoginDialog />
    </>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  )
}
