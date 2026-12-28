import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { TriangleAlert } from 'lucide-react'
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
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton, SkeletonText } from '@/components/ui/skeleton'

function Loading({ node }: { node: string | null }) {
  const { t } = useTranslation()
  return (
    <div className="wrap pt-10 md:pt-16" aria-busy="true">
      <p className="sr-only">{t('status.connecting')}</p>
      <div className="space-y-3">
        <Skeleton className="h-4 w-44 rounded-full" />
        <Skeleton className="h-11 w-64 rounded-full" />
      </div>
      {node && <Skeleton className="mt-6 h-14 w-full rounded-2xl" />}
      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: node ? 6 : 8 }, (_, i) => (
          <Card key={i} className="p-5">
            <SkeletonText lines={3} />
          </Card>
        ))}
      </div>
    </div>
  )
}

function LoadError() {
  const { t } = useTranslation()
  return (
    <div className="wrap pt-16">
      <div role="alert" className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
        <span className="mx-auto grid size-12 place-items-center rounded-full border border-warn-fill/30 bg-warn-fill/10 text-warn">
          <TriangleAlert className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-[18px] font-medium tracking-[-0.015em]">{t('app.loadError')}</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{t('app.loadErrorHint')}</p>
        <Button className="mt-5" variant="primary" onClick={() => start()}>
          {t('app.retry')}
        </Button>
      </div>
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
        className="fixed top-2 left-4 z-50 -translate-y-20 rounded-full bg-ink px-4 py-2 text-[13px] text-paper shadow-pop transition-transform focus:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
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
