import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dropdown, Empty, Segmented, Select, Statistic, Tag, Tooltip } from 'antd'
import {
  ApartmentOutlined,
  AppstoreOutlined,
  CheckOutlined,
  ClearOutlined,
  SwapOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import { adapter, useStore, useVisibleNodes } from '@/app/store'
import { setDensity, setGrouping, setView, useDensity, useGrouping, useView } from '@/app/prefs'
import { useExchangeRates } from '@/app/rates'
import type { View } from '@/core/settings'
import type { NodeInfo, Snapshot } from '@/core/model'
import { formatMoney, formatNumber, formatPercent, monthlyCost, ratio, splitBytes, splitSpeed } from '@/core/format'
import { costCurrency, FALLBACK_RATES, totalMonthlyCost } from '@/core/cost'
import { regionName, stripFlag } from '@/core/region'
import { groupCounts, parseFilterQuery, sectionize, serializeFilterQuery, type Filter } from '@/core/filter'
import { levelFor, type Level } from '@/components/meters'
import { RegionFlag, StatusDot } from '@/components/atoms'
import { NodeCard } from '@/components/NodeCard'
import { LedgerTable, type LedgerRow } from '@/components/LedgerTable'

/* ---------- sorting ---------- */

const SORT_KEYS = ['default', 'name', 'cpu', 'memory', 'network', 'traffic', 'uptime', 'expiry'] as const
type SortKey = (typeof SORT_KEYS)[number]
type Sort = { key: SortKey; desc: boolean }

const DEFAULT_DESC: Record<SortKey, boolean> = {
  default: false,
  name: false,
  cpu: true,
  memory: true,
  network: true,
  traffic: true,
  uptime: true,
  expiry: false,
}

function readSort(): Sort {
  try {
    const v = JSON.parse(localStorage.getItem('celadon:sort') ?? '') as Sort
    if (SORT_KEYS.includes(v.key)) return v
  } catch {
    /* default */
  }
  return { key: 'default', desc: false }
}

function sortValue(key: SortKey, n: NodeInfo, s: Snapshot | undefined): number | string {
  switch (key) {
    case 'name':
      return stripFlag(n.name).toLowerCase()
    case 'cpu':
      return s?.online ? s.cpu : -1
    case 'memory':
      return s?.online ? ratio(s.memUsed, s.memTotal || n.memTotal) : -1
    case 'network':
      return s?.online ? s.netUp + s.netDown : -1
    case 'traffic':
      return s ? s.totalUp + s.totalDown : -1
    case 'uptime':
      return s?.online ? s.uptime : -1
    case 'expiry':
      return n.expiredAt ?? Number.MAX_SAFE_INTEGER
    default:
      return n.weight
  }
}

/* ---------- filter ---------- */

const FILTER_KEY = 'celadon:filter'

function remember(filter: Filter) {
  try {
    localStorage.setItem(FILTER_KEY, JSON.stringify(filter))
  } catch {
    /* private mode */
  }
}

function readFilter(): Filter {
  const q = parseFilterQuery(window.location.search)
  if (q.groups !== undefined || q.region !== undefined) {
    const fromLink = { groups: q.groups ?? [], region: q.region ?? null }
    remember(fromLink)
    return fromLink
  }
  let stored: Partial<Filter> = {}
  try {
    stored = JSON.parse(localStorage.getItem(FILTER_KEY) ?? '{}') as Partial<Filter>
  } catch {
    /* nothing stored */
  }
  return {
    groups: Array.isArray(stored.groups) ? stored.groups.filter((g): g is string => typeof g === 'string') : [],
    region: typeof stored.region === 'string' ? stored.region : null,
  }
}

function showInAddress(filter: Filter) {
  const { pathname, search, hash } = window.location
  const next = serializeFilterQuery(search, filter)
  if (next !== search) window.history.replaceState(window.history.state, '', `${pathname}${next}${hash}`)
}

/* ---------- overview ---------- */

function Metric({
  label,
  value,
  sub,
  tone = '',
  className = '',
}: {
  label: string
  value: string | number
  sub?: ReactNode
  tone?: string
  className?: string
}) {
  const fed = useStore((s) => s.fed)
  return (
    <div className={`overview-metric min-w-0 py-3 md:py-4 lg:px-5 lg:py-5 lg:first:pl-0 ${className}`}>
      <Statistic
        title={label}
        value={fed ? value : '—'}
        styles={{ content: { fontSize: 24, fontWeight: 300, lineHeight: 1, paddingTop: 6 } }}
        className={fed ? tone : 'text-faint'}
      />
      {sub ? <p className="num mt-2 truncate text-[11px] text-muted">{fed ? sub : '—'}</p> : null}
    </div>
  )
}

const Pair = ({ up, down }: { up: string; down: string }) => (
  <>
    ↑ {up} · ↓ {down}
  </>
)

const anchorId = (group: string) => `group-${encodeURIComponent(group).replace(/%/g, '')}`

/* ---------- page ---------- */

export function HomePage() {
  const { t, i18n } = useTranslation()
  const nodes = useVisibleNodes()
  const snapshots = useStore((s) => s.snapshots)
  const connection = useStore((s) => s.connection)
  const settings = useStore((s) => s.settings)
  const description = useStore((s) => s.site?.description)
  const costTarget = costCurrency(i18n.language)
  const costRates = useExchangeRates(settings.costRateApiUrl)
  const view = useView(settings.defaultView)
  const density = useDensity(settings.defaultDensity)
  const grouping = useGrouping(settings.defaultGrouped ? 'grouped' : 'flat')
  const [filter, setFilterState] = useState<Filter>(readFilter)
  const setFilter = (next: Filter) => {
    setFilterState(next)
    remember(next)
    showInAddress(next)
  }
  const [sort, setSortState] = useState<Sort>(readSort)
  const setSort = (next: Sort) => {
    setSortState(next)
    try {
      localStorage.setItem('celadon:sort', JSON.stringify(next))
    } catch {
      /* private mode */
    }
  }

  const online = nodes.filter((n) => snapshots[n.id]?.online).length
  const offline = nodes.length - online
  const fed = useStore((s) => s.fed)

  const totals = useMemo(() => {
    let up = 0
    let down = 0
    let trafficUp = 0
    let trafficDown = 0
    let attention = 0
    let worst: { name: string; metric: 'cpu' | 'memory' | 'disk'; pct: number; level: Level } | null = null
    const costs: { amount: number; currency: string }[] = []
    for (const n of nodes) {
      const s = snapshots[n.id]
      if (s?.online) {
        up += s.netUp
        down += s.netDown
        const readings = [
          ['cpu', s.cpu],
          ['memory', ratio(s.memUsed, s.memTotal || n.memTotal)],
          ['disk', ratio(s.diskUsed, s.diskTotal || n.diskTotal)],
        ] as const
        let flagged = false
        for (const [metric, pct] of readings) {
          const level = levelFor(metric, pct)
          if (level === 'good') continue
          flagged = true
          const rank = level === 'danger' ? 1 : 0
          const worstRank = worst?.level === 'danger' ? 1 : 0
          if (!worst || rank > worstRank || (rank === worstRank && pct > worst.pct)) worst = { name: n.name, metric, pct, level }
        }
        if (flagged) attention++
      }
      if (s) {
        trafficUp += s.totalUp
        trafficDown += s.totalDown
      }
      const m = monthlyCost(n.price, n.billingCycle)
      if (m > 0) costs.push({ amount: m, currency: n.currency })
    }
    const costTotal = totalMonthlyCost(costs, costTarget, costRates)
    return {
      up,
      down,
      traffic: trafficUp + trafficDown,
      trafficUp,
      trafficDown,
      attention,
      worst,
      regions: new Set(nodes.map((n) => n.region).filter(Boolean)).size,
      cost: costTotal > 0 ? formatMoney(costTotal, costTarget === 'CNY' ? '¥' : '$') : '',
      paid: costs.length,
    }
  }, [nodes, snapshots, costTarget, costRates])

  const visible = useMemo(
    () => (settings.showOffline ? nodes : nodes.filter((n) => snapshots[n.id]?.online || (!fed && !snapshots[n.id]))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [nodes, fed, settings.showOffline, settings.showOffline ? 0 : online],
  )

  const regions = useMemo(() => {
    const counts = new Map<string, number>()
    for (const n of visible) if (n.region) counts.set(n.region, (counts.get(n.region) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [visible])

  const groups = useMemo(() => groupCounts(visible), [visible])
  const offerGroups = settings.showGroups && groups.length > 1
  const offerRegions = settings.showRegions && regions.length > 1

  const pickedGroups = useMemo(
    () => (offerGroups ? filter.groups.filter((g) => groups.some(([name]) => name === g)) : []),
    [offerGroups, filter.groups, groups],
  )
  const pickedRegion = offerRegions && filter.region && regions.some(([code]) => code === filter.region) ? filter.region : null
  const filtering = pickedGroups.length > 0 || pickedRegion !== null

  useEffect(() => {
    if (!visible.length) return
    showInAddress({ groups: pickedGroups, region: pickedRegion })
  }, [visible.length, pickedGroups, pickedRegion])

  const sections = useMemo(() => {
    const inRegion = pickedRegion ? visible.filter((n) => n.region === pickedRegion) : visible
    const dir = sort.desc ? -1 : 1
    return sectionize(inRegion, pickedGroups, offerGroups && grouping === 'grouped').map(({ name, titled, nodes: members }) => {
      const rows = [...members].sort((a, b) => {
        const va = sortValue(sort.key, a, snapshots[a.id])
        const vb = sortValue(sort.key, b, snapshots[b.id])
        const c = typeof va === 'string' ? va.localeCompare(vb as string) : (va as number) - (vb as number)
        return c * dir || a.weight - b.weight || a.name.localeCompare(b.name)
      })
      let up = 0
      let down = 0
      for (const n of rows) {
        const s = snapshots[n.id]
        if (s?.online) {
          up += s.netUp
          down += s.netDown
        }
      }
      return { name, titled, rows, up, down }
    })
  }, [visible, pickedRegion, pickedGroups, offerGroups, grouping, sort, snapshots])

  const shown = sections.reduce((n, s) => n + s.rows.length, 0)

  const sortItems = SORT_KEYS.filter((k) => k !== 'expiry' || adapter.capabilities.billing).map((key) => ({
    key,
    label: t(`sort.${key}`),
    icon: sort.key === key ? <CheckOutlined /> : undefined,
    onClick: () => setSort(sort.key === key ? { key, desc: !sort.desc } : { key, desc: DEFAULT_DESC[key] }),
  }))

  return (
    <div className="wrap pt-10 md:pt-16">
      <section className="fade-in">
        <p className="eyebrow flex flex-wrap items-center gap-x-2 gap-y-1">
          <StatusDot online={connection === 'open' && fed} pending={!fed} />
          {connection === 'closed' && fed ? t('status.reconnecting') : connection === 'open' && fed ? t('status.live') : t('status.connecting')}
          {nodes.length > 0 && fed && (
            <>
              <span className="text-faint">/</span>
              <span className={`normal-case tracking-normal ${offline ? 'text-danger' : ''}`}>
                {offline === 0 ? t('status.allOnline') : t('status.someOffline', { count: offline })}
              </span>
            </>
          )}
          {nodes.length === 0 && (
            <>
              <span className="text-faint">/</span>
              <span className="normal-case tracking-normal">{t('status.noNodes')}</span>
            </>
          )}
        </p>

        {settings.showOverview && (
          <div
            className={`mt-4 grid grid-cols-3 gap-x-4 border-y border-line lg:gap-x-0 lg:divide-x lg:divide-line ${
              settings.showCost && totals.cost ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
            }`}
          >
            <Metric
              label={t('overview.nodes')}
              tone={offline ? 'text-danger' : ''}
              value={`${online} / ${nodes.length}`}
              sub={totals.regions > 0 ? t('overview.regions', { count: totals.regions }) : undefined}
            />
            <Metric
              label={t('overview.bandwidth')}
              value={`${splitSpeed(totals.up + totals.down).value} ${splitSpeed(totals.up + totals.down).unit}`}
              sub={<Pair up={`${splitSpeed(totals.up).value} ${splitSpeed(totals.up).unit}`} down={`${splitSpeed(totals.down).value} ${splitSpeed(totals.down).unit}`} />}
            />
            <Metric
              label={t('overview.traffic')}
              value={`${splitBytes(totals.traffic).value} ${splitBytes(totals.traffic).unit}`}
              sub={
                <Pair
                  up={`${splitBytes(totals.trafficUp).value} ${splitBytes(totals.trafficUp).unit}`}
                  down={`${splitBytes(totals.trafficDown).value} ${splitBytes(totals.trafficDown).unit}`}
                />
              }
            />
            <Metric
              label={t('overview.attention')}
              className={settings.showCost && totals.cost ? 'col-span-2 lg:col-span-1' : 'col-span-3 lg:col-span-1'}
              tone={totals.worst?.level === 'danger' ? 'text-danger' : totals.worst ? 'text-warn' : ''}
              value={totals.attention}
              sub={
                totals.worst
                  ? `${stripFlag(totals.worst.name)} · ${t(`metric.${totals.worst.metric}`)} ${formatPercent(totals.worst.pct)}%`
                  : t('overview.allClear')
              }
            />
            {settings.showCost && totals.cost && (
              <Metric
                label={t('overview.cost')}
                value={`${totals.cost}${t('unit.perMonth')}`}
                sub={
                  costTarget === 'CNY'
                    ? `${t('overview.costNodes', { count: totals.paid })} · ${t('overview.costRate', { rate: formatNumber(costRates.CNY ?? FALLBACK_RATES.CNY, 2) })}`
                    : t('overview.costNodes', { count: totals.paid })
                }
              />
            )}
          </div>
        )}
        {description && description !== 'A simple server monitor tool.' && (
          <p className="mt-3 max-w-[60ch] text-[14px] leading-relaxed text-muted">{description}</p>
        )}
      </section>

      <section className="home-toolbar mt-8 flex flex-wrap items-center gap-2 md:flex-nowrap">
        {offerGroups && (
          <div className="flex items-center gap-1">
            <Select
              mode="multiple"
              allowClear
              maxTagCount="responsive"
              value={pickedGroups}
              onChange={(v) => setFilter({ groups: v as string[], region: pickedRegion })}
              placeholder={`${t('toolbar.groups')} · ${t('toolbar.all')}`}
              options={groups.map(([name, count]) => ({ value: name, label: `${name || t('toolbar.ungrouped')} (${count})` }))}
              style={{ minWidth: 150 }}
              aria-label={t('toolbar.groups')}
            />
            <Tooltip title={t('toolbar.grouped')}>
              <Button
                type={grouping === 'grouped' ? 'primary' : 'default'}
                shape="circle"
                icon={<ApartmentOutlined />}
                aria-label={t('toolbar.grouped')}
                aria-pressed={grouping === 'grouped'}
                disabled={pickedGroups.length === 1}
                onClick={() => setGrouping(grouping === 'grouped' ? 'flat' : 'grouped')}
              />
            </Tooltip>
          </div>
        )}

        {offerRegions ? (
          <div className="scroll-x order-last flex min-w-0 basis-full gap-1 py-1 md:order-none md:flex-1 md:basis-auto" role="group" aria-label={t('toolbar.regions')}>
            {regions.map(([code, count]) => (
              <Tag.CheckableTag
                key={code}
                checked={pickedRegion === code}
                onChange={() => setFilter({ groups: pickedGroups, region: pickedRegion === code ? null : code })}
                aria-label={regionName(code, i18n.language)}
              >
                <span className="inline-flex items-center gap-1.5">
                  <RegionFlag code={code} />
                  <span className="font-mono tracking-wide">{code}</span>
                  <span className="num text-muted">{count}</span>
                </span>
              </Tag.CheckableTag>
            ))}
          </div>
        ) : (
          <div className="flex-1" />
        )}

        {filtering && (
          <Button type="link" icon={<ClearOutlined />} onClick={() => setFilter({ groups: [], region: null })}>
            {t('toolbar.clear')}
          </Button>
        )}

        <Dropdown menu={{ items: sortItems }} trigger={['click']}>
          <Button icon={<SwapOutlined />} aria-label={t('toolbar.sort')}>
            <span className="hidden sm:inline">{t(`sort.${sort.key}`)}</span>
            <span className="sr-only">{t('toolbar.sort')}</span>
          </Button>
        </Dropdown>

        <Segmented
          aria-label={t('toolbar.view')}
          value={view}
          onChange={(v) => setView(v as View)}
          options={[
            { value: 'ledger', label: <span title={t('toolbar.list')} aria-label={t('toolbar.list')}><UnorderedListOutlined /></span> },
            { value: 'cards', label: <span title={t('toolbar.grid')} aria-label={t('toolbar.grid')}><AppstoreOutlined /></span> },
          ]}
        />

        {view === 'ledger' && (
          <span className="hidden md:inline-flex">
            <Segmented
              aria-label={t('toolbar.density')}
              value={density}
              onChange={(v) => setDensity(v as 'comfortable' | 'compact')}
              options={[
                { value: 'comfortable', label: <span title={t('toolbar.comfortable')} aria-label={t('toolbar.comfortable')}>≡</span> },
                { value: 'compact', label: <span title={t('toolbar.compact')} aria-label={t('toolbar.compact')}>≣</span> },
              ]}
            />
          </span>
        )}
      </section>

      <section className="mt-4" data-stale={fed && connection !== 'open' ? '' : undefined}>
        {shown === 0 ? (
          <Empty description={t('toolbar.empty')} className="py-16" />
        ) : (
          sections.map((section) => (
            <div key={section.name || 'ungrouped'}>
              {section.titled && (
                <div id={anchorId(section.name)} className="mt-10 flex scroll-mt-20 items-baseline gap-3 border-t border-line pt-3 first:mt-0">
                  <h2 className="text-[13px] font-medium tracking-[-0.01em]">{section.name || t('toolbar.ungrouped')}</h2>
                  <span className="num text-[12px] text-muted">{t('unit.nodes', { count: section.rows.length })}</span>
                  <span className="num ml-auto text-[12px] text-muted">
                    ↑ {splitSpeed(section.up).value} {splitSpeed(section.up).unit} · ↓ {splitSpeed(section.down).value} {splitSpeed(section.down).unit}
                  </span>
                </div>
              )}
              {view === 'cards' ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {section.rows.map((node) => (
                    <NodeCard key={node.id} node={node} snap={snapshots[node.id]} pending={!fed && !snapshots[node.id]} />
                  ))}
                </div>
              ) : (
                <LedgerTable
                  density={density}
                  rows={section.rows.map<LedgerRow>((node) => ({ node, snap: snapshots[node.id], pending: !fed && !snapshots[node.id] }))}
                />
              )}
            </div>
          ))
        )}
        {shown > 0 && (
          <p className="num mt-4 text-[12px] text-muted">
            {filtering ? t('status.shown', { shown, count: nodes.length }) : t('status.summary', { online, count: nodes.length })}
          </p>
        )}
      </section>
    </div>
  )
}
