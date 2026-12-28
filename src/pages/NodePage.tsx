import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { adapter, getLive, useStore, useVisibleNodes } from '@/app/store'
import { Link, navigate } from '@/app/router'
import type { HistoryPoint, NodeInfo, Snapshot } from '@/core/model'
import { formatBytes, formatClock, formatNumber, formatPercent, formatSpeed, ratio, trafficUsed } from '@/core/format'
import { regionName, stripFlag } from '@/core/region'
import { summariseDay } from '@/core/summary'
import { pingColor } from '@/core/ping'
import { NodeCharts } from '@/components/Charts'
import { HourGrid } from '@/components/HourGrid'
import { levelFor, ReadingBar } from '@/components/meters'
import { Bytes, Percent, Speed, StatusDot, useBilling, useRelativeTime, useUptime } from '@/components/atoms'
import { Button } from '@/components/ui/button'
import { Descriptions } from '@/components/ui/descriptions'
import { Empty } from '@/components/ui/empty'
import { Select } from '@/components/ui/select'
import { cn } from '@/components/ui/utils'

/* ---------- pieces ---------- */

function Stat({
  label,
  children,
  sub,
  instrument,
}: {
  label: string
  children: ReactNode
  sub?: ReactNode
  instrument?: ReactNode
}) {
  return (
    <div className="min-w-0 py-5 md:px-5 md:first:pl-0">
      <p className="text-[12.5px] font-medium tracking-[0.01em] text-muted">{label}</p>
      <div className="num mt-2 truncate text-[26px] leading-none font-light tracking-[-0.03em]">{children}</div>
      {instrument && <div className="mt-3">{instrument}</div>}
      {sub && <p className="num mt-2 truncate text-[12px] text-muted">{sub}</p>}
    </div>
  )
}

function InfoList({ title, rows }: { title: string; rows: [string, ReactNode][] }) {
  const visible = rows.filter(([, v]) => v !== '' && v !== null && v !== undefined)
  if (!visible.length) return null
  return (
    <section>
      <h2 className="eyebrow mb-3">{title}</h2>
      <Descriptions items={visible.map(([label, children], i) => ({ key: `${i}-${label}`, label, children }))} />
    </section>
  )
}

function NodeSwitcher({ current }: { current: NodeInfo }) {
  const { t } = useTranslation()
  const nodes = useVisibleNodes()
  const snapshots = useStore((s) => s.snapshots)
  const fed = useStore((s) => s.fed)
  return (
    <Select
      searchable
      className="w-full"
      value={current.id}
      ariaLabel={t('node.switch')}
      placeholder={t('node.switch')}
      searchPlaceholder={t('node.switch')}
      onChange={(id) => navigate(adapter.nodePath(id))}
      options={nodes.map((n) => ({
        value: n.id,
        label: stripFlag(n.name),
        title: stripFlag(n.name),
      }))}
      renderValue={() => (
        <span className="flex items-center gap-2">
          <StatusDot online={Boolean(snapshots[current.id]?.online)} pending={!fed && !snapshots[current.id]} />
          {t('node.switch')}
        </span>
      )}
    />
  )
}

/* ---------- today's traffic and 24 h peak ---------- */

function useWeekHistory(id: string) {
  const recordHours = useStore((s) => s.site?.recordHours ?? 0)
  const supported = adapter.capabilities.history && recordHours >= 168
  const [points, setPoints] = useState<HistoryPoint[] | null>(null)
  useEffect(() => {
    if (!supported) return
    let cancelled = false
    adapter
      .loadHistory(id, 168)
      .then((p) => !cancelled && setPoints(p))
      .catch(() => !cancelled && setPoints([]))
    return () => {
      cancelled = true
    }
  }, [id, supported])
  return supported ? points : null
}

function useDaySummary(id: string, snap: Snapshot | undefined) {
  const [points, setPoints] = useState<HistoryPoint[] | null>(null)
  const [nonce, setNonce] = useState(0)
  useEffect(() => {
    if (!adapter.capabilities.history) return
    let cancelled = false
    adapter
      .loadHistory(id, 24)
      .then((p) => !cancelled && setPoints(p))
      .catch(() => !cancelled && setPoints([]))
    return () => {
      cancelled = true
    }
  }, [id, nonce])
  const midnight = new Date().setHours(0, 0, 0, 0)
  const summary = points && points.length && snap ? summariseDay(points, snap, midnight) : null
  return { summary, refresh: () => setNonce((n) => n + 1) }
}

/* ---------- page ---------- */

export function NodePage({ id }: { id: string }) {
  const { t, i18n } = useTranslation()
  const nodes = useVisibleNodes()
  const nodeId = decodeURIComponent(id)
  const node = nodes.find((n) => n.id === nodeId)
  const snap = useStore((s) => s.snapshots[nodeId])
  const siteName = useStore((s) => s.settings.siteTitle || s.site?.name || '')
  const uptime = useUptime()
  const relative = useRelativeTime()
  const billing = useBilling()
  const day = useDaySummary(nodeId, snap)
  const week = useWeekHistory(nodeId)
  const liveTick = useStore((s) => s.liveVersion)
  const fed = useStore((s) => s.fed)

  const liveNet = useMemo(() => {
    const points = getLive(nodeId)
    return { up: points.length ? points[points.length - 1].netUp : 0, down: points.length ? points[points.length - 1].netDown : 0 }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeId, liveTick])

  useEffect(() => {
    if (node) document.title = `${stripFlag(node.name)} · ${siteName}`
  }, [node, siteName])

  if (!node) {
    return (
      <div className="wrap pt-16">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md text-[13px] text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        >
          <ArrowLeft className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
          {t('node.back')}
        </Link>
        <Empty className="mt-16" description={t('node.notFound')} />
      </div>
    )
  }

  const online = Boolean(snap?.online)
  const pending = !snap && !fed
  const memTotal = snap?.memTotal || node.memTotal
  const diskTotal = snap?.diskTotal || node.diskTotal
  const used = snap ? trafficUsed(node.trafficLimitType, snap.totalUp, snap.totalDown) : 0
  const price = billing.price(node)
  const expiry = billing.expiry(node)
  const region = regionName(node.region, i18n.language)
  const clock = (at: number) => formatClock(at, false, i18n.language)
  const cpuPct = snap?.cpu ?? 0
  const memPct = snap ? ratio(snap.memUsed, memTotal) : 0
  const diskPct = snap ? ratio(snap.diskUsed, diskTotal) : 0
  const gpuText = snap?.gpus?.length ? (
    <span className="flex min-w-0 flex-col gap-0.5">
      {snap.gpus.map((g, i) => (
        <span key={i} className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className="inline-block size-2 shrink-0 rounded-full" style={{ background: pingColor(i) }} />
          <span className="min-w-0 truncate">{g.name || `${t('metric.gpu')} ${i + 1}`}</span>
          <span className="num text-muted">{formatPercent(g.utilization)}%</span>
        </span>
      ))}
    </span>
  ) : (
    node.gpuName || ''
  )

  return (
    <div className="wrap pt-8 md:pt-12">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md text-[13px] text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        >
          <ArrowLeft className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
          {t('node.back')}
        </Link>
        <div className="flex min-w-0 max-w-[220px] flex-1 items-center justify-end sm:w-[220px] sm:flex-none">
          <NodeSwitcher current={node} />
        </div>
      </div>

      <header className="fade-in mt-8 md:mt-10">
        <p className="eyebrow flex flex-wrap items-center gap-x-2 gap-y-1">
          {node.region && <span>{region}</span>}
          {node.region && node.groups[0] && <span className="text-faint">/</span>}
          {node.groups[0] && <span className="normal-case tracking-normal">{node.groups.join(' · ')}</span>}
        </p>
        <h1 className="mt-4 text-[34px] leading-[1.1] font-light tracking-[-0.035em] break-words md:text-[50px]">{stripFlag(node.name)}</h1>
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-muted">
          <span className="inline-flex items-center gap-2 text-ink">
            <StatusDot online={online} pending={pending} />
            {pending ? t('status.connecting') : online ? t('status.online') : t('status.offline')}
          </span>
          {online && (
            <>
              <span className="text-faint">·</span>
              <span>
                {t('metric.uptime')} <span className="num text-ink">{uptime(snap!.uptime)}</span>
              </span>
            </>
          )}
          {snap?.at ? (
            <>
              <span className="text-faint">·</span>
              <span className="num">{online ? clock(snap.at) : t('status.lastSeen', { time: relative(snap.at) })}</span>
            </>
          ) : null}
        </p>
      </header>

      <section className={cn('mt-10 grid grid-cols-2 border-y border-line md:grid-cols-3 md:divide-x md:divide-line xl:grid-cols-5', !online && 'opacity-50')}>
        <Stat
          label={t('metric.cpu')}
          sub={node.cpuCores ? t('metric.cores', { count: node.cpuCores }) : undefined}
          instrument={<ReadingBar percent={cpuPct} level={levelFor('cpu', cpuPct)} steps={Math.min(16, Math.max(4, node.cpuCores))} />}
        >
          <Percent value={cpuPct} />
        </Stat>
        <Stat
          label={t('metric.memory')}
          sub={`${formatBytes(snap?.memUsed ?? 0)} / ${formatBytes(memTotal)}`}
          instrument={<ReadingBar percent={memPct} level={levelFor('memory', memPct)} steps={10} />}
        >
          <Percent value={memPct} />
        </Stat>
        <Stat
          label={t('metric.disk')}
          sub={`${formatBytes(snap?.diskUsed ?? 0)} / ${formatBytes(diskTotal)}`}
          instrument={<ReadingBar percent={diskPct} level={levelFor('disk', diskPct)} steps={10} />}
        >
          <Percent value={diskPct} />
        </Stat>
        <Stat label={t('metric.network')} sub={`↑ ${formatBytes(snap?.totalUp ?? 0)} · ↓ ${formatBytes(snap?.totalDown ?? 0)}`}>
          <span className="flex flex-col text-[0.5em] leading-tight">
            <span className="whitespace-nowrap">
              <span className="mr-0.5 text-muted">↑</span>
              <Speed value={liveNet.up} />
            </span>
            <span className="whitespace-nowrap">
              <span className="mr-0.5 text-muted">↓</span>
              <Speed value={liveNet.down} />
            </span>
          </span>
        </Stat>
        <Stat label={t('metric.load')} sub={`${t('metric.process')} ${snap?.process ?? 0}`}>
          <span className="num">{formatNumber(snap?.load1 ?? 0)}</span>
          <span className="num ml-2 text-[0.55em] text-muted">
            {formatNumber(snap?.load5 ?? 0)} · {formatNumber(snap?.load15 ?? 0)}
          </span>
        </Stat>
      </section>

      <div className="mt-14 grid gap-10 md:grid-cols-2 xl:grid-cols-3">
        <InfoList
          title={t('node.system')}
          rows={[
            [t('node.os'), node.os],
            [t('node.arch'), node.arch],
            [t('node.cpu'), node.cpuName + (node.cpuCores ? ` × ${node.cpuCores}` : '')],
            [t('node.gpu'), gpuText],
            [t('node.virtualization'), node.virtualization],
            [t('node.kernel'), node.kernel],
          ]}
        />
        <InfoList
          title={t('node.network')}
          rows={[
            [
              t('node.today'),
              day.summary ? (
                <span key="t" className="inline-flex items-center gap-2">
                  <span className="num">
                    ↑ {formatBytes(day.summary.todayUp)} · ↓ {formatBytes(day.summary.todayDown)}
                  </span>
                  <Button variant="ghost" size="icon-sm" className="size-7" aria-label={t('node.refresh')} onClick={day.refresh}>
                    <RefreshCw className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
                  </Button>
                </span>
              ) : (
                ''
              ),
            ],
            [
              t('node.peak'),
              day.summary ? (
                <span key="p" className="num flex flex-col items-end leading-relaxed">
                  <span>
                    ↑ {formatSpeed(day.summary.peakUp)} <span className="text-muted">{clock(day.summary.peakUpAt)}</span>
                  </span>
                  <span>
                    ↓ {formatSpeed(day.summary.peakDown)} <span className="text-muted">{clock(day.summary.peakDownAt)}</span>
                  </span>
                </span>
              ) : (
                ''
              ),
            ],
            [`${t('metric.upload')} · ${t('node.totals')}`, <Bytes key="u" value={snap?.totalUp ?? 0} />],
            [`${t('metric.download')} · ${t('node.totals')}`, <Bytes key="d" value={snap?.totalDown ?? 0} />],
            [
              t('metric.quota'),
              node.trafficLimit > 0 ? (
                <span key="q" className="num">
                  {formatBytes(used)} / {formatBytes(node.trafficLimit)}
                </span>
              ) : adapter.capabilities.trafficLimit ? (
                t('metric.unlimited')
              ) : (
                ''
              ),
            ],
            [t('metric.connections'), snap ? <span key="c" className="num">TCP {snap.tcp} · UDP {snap.udp}</span> : ''],
            [t('metric.swap'), node.swapTotal ? <span key="s" className="num">{formatBytes(snap?.swapUsed ?? 0)} / {formatBytes(node.swapTotal)}</span> : ''],
          ]}
        />
        <InfoList
          title={t('node.billing')}
          rows={[
            [t('metric.price'), price],
            [
              t('metric.expiry'),
              expiry ? (
                <span key="e" className={expiry.level === 'danger' ? 'text-danger' : expiry.level === 'warn' ? 'text-warn' : ''}>
                  {node.expiredAt && expiry.text !== t('expiry.longTerm') ? `${new Date(node.expiredAt).toLocaleDateString(i18n.language)} · ` : ''}
                  {expiry.text}
                </span>
              ) : (
                ''
              ),
            ],
            [t('metric.autoRenew'), node.expiredAt && node.autoRenewal ? '✓' : ''],
            [t('node.region'), node.region ? `${region} (${node.region})` : ''],
            [t('node.group'), node.groups.join(' · ')],
          ]}
        />
      </div>

      {week && week.length > 0 && (
        <div className="mt-14">
          <HourGrid points={week} />
        </div>
      )}

      {node.note && <p className="mt-10 max-w-[70ch] text-[14px] leading-relaxed whitespace-pre-line text-muted">{node.note}</p>}

      <NodeCharts key={node.id} node={node} snap={snap} />
    </div>
  )
}
