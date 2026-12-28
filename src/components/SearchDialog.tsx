import { useMemo, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CornerDownLeft, Search } from 'lucide-react'
import { adapter, useStore, useVisibleNodes } from '@/app/store'
import { closeDialog, useDialog } from '@/app/ui'
import { navigate } from '@/app/router'
import { regionName, stripFlag } from '@/core/region'
import { formatPercent } from '@/core/format'
import { RegionTag, StatusDot } from './atoms'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Empty } from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { cn } from '@/components/ui/utils'

function SearchPanel() {
  const { t, i18n } = useTranslation()
  const nodes = useVisibleNodes()
  const snapshots = useStore((s) => s.snapshots)
  const fed = useStore((s) => s.fed)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const results = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
    const haystack = (n: (typeof nodes)[number]) =>
      [n.name, n.region, regionName(n.region, i18n.language), ...n.groups, ...n.tags, n.os].join(' ').toLowerCase()
    return nodes.filter((n) => terms.every((term) => haystack(n).includes(term))).slice(0, 50)
  }, [nodes, query, i18n.language])

  const open = (id: string) => {
    closeDialog('search')
    navigate(adapter.nodePath(id))
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = (active + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % Math.max(1, results.length)
      setActive(next)
      document.getElementById(`search-option-${next}`)?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault()
      open(results[active].id)
    }
  }

  return (
    <div onKeyDown={onKeyDown}>
      <div className="flex h-14 items-center gap-3 border-b border-line/80 px-5">
        <Search className="size-4 shrink-0 text-muted" aria-hidden="true" />
        <Input
          autoFocus
          variant="borderless"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          placeholder={t('toolbar.searchPlaceholder')}
          aria-label={t('toolbar.search')}
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={results[active] ? `search-option-${active}` : undefined}
          className="flex-1 text-[16px]"
        />
        <kbd className="rounded-md border border-line bg-wash/60 px-1.5 py-0.5 font-mono text-[10.5px] text-muted">Esc</kbd>
      </div>
      <div id="search-results" role="listbox" className="max-h-[min(420px,60dvh)] overflow-y-auto p-2">
        {results.map((n, i) => {
          const s = snapshots[n.id]
          return (
            <button
              key={n.id}
              id={`search-option-${i}`}
              type="button"
              role="option"
              aria-selected={i === active}
              tabIndex={-1}
              onMouseMove={() => setActive(i)}
              onClick={() => open(n.id)}
              className={cn(
                'flex h-12 w-full items-center gap-3 rounded-xl px-3 text-left transition-colors focus:outline-none',
                i === active ? 'bg-wash text-ink' : 'text-ink hover:bg-wash/50',
              )}
            >
              <StatusDot online={Boolean(s?.online)} pending={!fed && !s} />
              <span className="min-w-0 flex-1 truncate text-[14px]">{stripFlag(n.name)}</span>
              <span className="hidden truncate text-[12px] text-muted sm:block">{n.groups[0]}</span>
              <RegionTag code={n.region} />
              <span className="num w-12 text-right text-[12px] text-muted">{s?.online ? `${formatPercent(s.cpu)}%` : '—'}</span>
            </button>
          )
        })}
        {results.length === 0 && (
          <Empty description={t('toolbar.noResults')} compact className="border-0 py-10" />
        )}
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-line/80 px-5 py-3 text-[12px] text-muted">
        <CornerDownLeft className="size-3.5" aria-hidden="true" />
        {t('toolbar.searchHint')}
      </div>
    </div>
  )
}

export function SearchDialog() {
  const { t } = useTranslation()
  const open = useDialog('search')
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) closeDialog('search')
      }}
    >
      <DialogContent
        showCloseButton={false}
        position="top"
        className="max-w-[600px] overflow-hidden rounded-2xl p-0 sm:top-[12vh]"
      >
        <DialogTitle className="sr-only">{t('toolbar.search')}</DialogTitle>
        <DialogDescription className="sr-only">{t('toolbar.searchPlaceholder')}</DialogDescription>
        <SearchPanel />
      </DialogContent>
    </Dialog>
  )
}
