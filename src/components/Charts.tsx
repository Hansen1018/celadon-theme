import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshCw } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { adapter, getLive, useStore } from '@/app/store'
import type { HistoryPoint, NodeInfo, PingData, Snapshot } from '@/core/model'
import { formatBytes, formatClock, formatNumber, formatPercent, formatSpeed } from '@/core/format'
import { buildPingRows, cutPingPeaks, pingColor } from '@/core/ping'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Empty } from '@/components/ui/empty'
import { Segmented } from '@/components/ui/segmented'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { OnlineHistory } from './OnlineHistory'

type Tab = 'load' | 'ping' | 'online'

function useTimeFormats(hours: number) {
  const { i18n } = useTranslation()
  const long = hours >= 24
  return {
    axis: (t: number) =>
      hours >= 168
        ? new Date(t).toLocaleDateString(i18n.language, { month: 'numeric', day: 'numeric' })
        : formatClock(t, false, i18n.language),
    tooltip: (t: number) =>
      new Date(t).toLocaleString(i18n.language, {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        ...(long ? { month: 'numeric', day: 'numeric' } : { second: '2-digit' }),
      }),
  }
}

interface Series {
  key: string
  label: string
  color: string
  pick: (p: HistoryPoint) => number
  /** Right-axis series stay readable when one scale (Swap) is tiny beside another (Memory). */
  yAxisId?: 'left' | 'right'
}

function chartRows(points: HistoryPoint[], series: Series[]) {
  return points.map((p) => {
    const row: Record<string, number> = { t: p.at }
    for (const s of series) row[s.key] = s.pick(p)
    return row
  })
}

interface TipEntry {
  name?: string | number
  value?: unknown
  color?: string
}

function ChartTip({
  active,
  payload,
  label,
  format,
  labelFormat,
}: {
  active?: boolean
  payload?: readonly TipEntry[]
  label?: unknown
  format: (value: number) => string
  labelFormat: (value: unknown) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-[132px] rounded-xl border border-line bg-surface/95 px-3 py-2 text-[12px] shadow-pop backdrop-blur-sm">
      <p className="num mb-1.5 text-[10.5px] tracking-wide text-muted">{labelFormat(label)}</p>
      <div className="space-y-1">
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full"
              style={{ background: entry.color ?? 'var(--chart-1)' }}
            />
            <span className="text-muted">{entry.name}</span>
            <span className="num ml-auto pl-4 text-ink">{format(Number(entry.value))}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function HistoryChart({
  points,
  series,
  hours,
  format,
  yMax,
  rightMax,
  rightFormat,
}: {
  points: HistoryPoint[]
  series: Series[]
  hours: number
  format: (v: number) => string
  yMax?: number
  rightMax?: number
  rightFormat?: (v: number) => string
}) {
  const fmt = useTimeFormats(hours)
  const rows = chartRows(points, series)
  return (
    <ResponsiveContainer width="100%" height={170}>
      <AreaChart data={rows} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="var(--line)" vertical={false} strokeDasharray="2 4" />
        <XAxis
          dataKey="t"
          tickFormatter={(v: number) => fmt.axis(v)}
          tick={{ fontSize: 10, fill: 'var(--muted)' }}
          tickLine={false}
          axisLine={{ stroke: 'var(--line)' }}
          minTickGap={30}
        />
        <YAxis
          yAxisId="left"
          width={54}
          tickFormatter={(v: number) => format(v)}
          tick={{ fontSize: 10, fill: 'var(--muted)' }}
          tickLine={false}
          axisLine={false}
          domain={[0, yMax ?? 'auto']}
        />
        {rightMax !== undefined && (
          <YAxis
            yAxisId="right"
            orientation="right"
            width={54}
            tickFormatter={(v: number) => (rightFormat ?? format)(v)}
            tick={{ fontSize: 10, fill: 'var(--muted)' }}
            tickLine={false}
            axisLine={false}
            domain={[0, rightMax]}
          />
        )}
        <ChartTooltip
          cursor={{ stroke: 'var(--line-strong)', strokeDasharray: '3 3' }}
          wrapperStyle={{ outline: 'none' }}
          content={<ChartTip format={format} labelFormat={(v) => fmt.tooltip(Number(v))} />}
        />
        {series.map((s) => (
          <Area
            key={s.key}
            dataKey={s.key}
            name={s.label}
            yAxisId={s.yAxisId ?? 'left'}
            type="monotone"
            stroke={s.color}
            fill={s.color}
            fillOpacity={0.12}
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}

function ChartCard({ title, value, children }: { title: string; value?: string; children: ReactNode }) {
  return (
    <Card className="chart-card p-4">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h3 className="text-[12.5px] font-medium tracking-[0.01em] text-muted">{title}</h3>
        {value && <p className="num truncate text-[12.5px] text-ink">{value}</p>}
      </div>
      {children}
    </Card>
  )
}

function LoadCharts({ node, points, hours, snap }: { node: NodeInfo; points: HistoryPoint[]; hours: number; snap?: Snapshot }) {
  const { t } = useTranslation()
  const memTotal = snap?.memTotal || node.memTotal
  const swapTotal = snap?.swapTotal || node.swapTotal
  const diskTotal = snap?.diskTotal || node.diskTotal
  const last = points[points.length - 1]
  const s = (key: string, label: string, color: string, pick: (p: HistoryPoint) => number): Series => ({ key, label, color, pick })
  const gpuReadings = snap?.gpus ?? []

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <ChartCard title={t('metric.cpu')} value={last ? `${formatPercent(last.cpu)}%` : undefined}>
        <HistoryChart points={points} hours={hours} yMax={100} format={(v) => `${formatNumber(v, 0)}%`} series={[s('cpu', t('metric.cpu'), 'var(--chart-1)', (p) => p.cpu)]} />
      </ChartCard>
      {gpuReadings.length > 0 && (
        <ChartCard
          title={t('metric.gpu')}
          value={last && gpuReadings.length === 1 ? `${formatPercent(last.gpuUsage?.[0] ?? gpuReadings[0].utilization)}%` : undefined}
        >
          <HistoryChart
            points={points}
            hours={hours}
            yMax={100}
            format={(v) => `${formatNumber(v, 0)}%`}
            series={gpuReadings.map((g, i) => ({
              key: `gpu-${i}`,
              label: g.name || `${t('metric.gpu')} ${i + 1}`,
              color: pingColor(i),
              pick: (p: HistoryPoint) => p.gpuUsage?.[i] ?? 0,
            }))}
          />
          <ul className="mt-3 divide-y divide-line/70 border-t border-line/70">
            {gpuReadings.map((g, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 py-1.5 text-[12px]">
                <span aria-hidden="true" className="inline-block size-2 shrink-0 rounded-full" style={{ background: pingColor(i) }} />
                <span className="min-w-0 truncate" title={g.name || undefined}>
                  {g.name || `${t('metric.gpu')} ${i + 1}`}
                </span>
                <span className="num ml-auto text-muted">{formatPercent(last?.gpuUsage?.[i] ?? g.utilization)}%</span>
              </li>
            ))}
          </ul>
        </ChartCard>
      )}
      <ChartCard title={t('metric.memory')} value={last ? `${formatBytes(last.memUsed)} / ${formatBytes(memTotal)}` : undefined}>
        <HistoryChart
          points={points}
          hours={hours}
          yMax={memTotal || undefined}
          rightMax={swapTotal || undefined}
          rightFormat={(v) => formatBytes(v, 1)}
          format={(v) => formatBytes(v, 1)}
          series={[
            s('mem', t('metric.memory'), 'var(--chart-1)', (p) => p.memUsed),
            ...(swapTotal ? [{ ...s('swap', t('metric.swap'), 'var(--chart-3)', (p) => p.swapUsed), yAxisId: 'right' as const }] : []),
          ]}
        />
        {swapTotal > 0 && (
          <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[11px] text-muted">
            <span aria-hidden="true" className="inline-block size-2 shrink-0 rounded-full" style={{ background: 'var(--chart-3)' }} />
            <span>
              {t('metric.swap')} <span className="num">{formatBytes(last?.swapUsed ?? 0)} / {formatBytes(swapTotal)}</span>
            </span>
          </div>
        )}
      </ChartCard>
      <ChartCard title={t('metric.disk')} value={last ? `${formatBytes(last.diskUsed)} / ${formatBytes(diskTotal)}` : undefined}>
        <HistoryChart points={points} hours={hours} yMax={diskTotal || undefined} format={(v) => formatBytes(v, 0)} series={[s('disk', t('metric.disk'), 'var(--chart-1)', (p) => p.diskUsed)]} />
      </ChartCard>
      <ChartCard title={t('metric.network')} value={last ? `↑ ${formatSpeed(last.netUp)} · ↓ ${formatSpeed(last.netDown)}` : undefined}>
        <HistoryChart
          points={points}
          hours={hours}
          format={(v) => formatSpeed(v)}
          series={[s('up', t('metric.upload'), 'var(--chart-1)', (p) => p.netUp), s('down', t('metric.download'), 'var(--chart-2)', (p) => p.netDown)]}
        />
      </ChartCard>
      <ChartCard title={t('metric.connections')} value={last ? `TCP ${last.tcp} · UDP ${last.udp}` : undefined}>
        <HistoryChart
          points={points}
          hours={hours}
          format={(v) => formatNumber(v, 0)}
          series={[s('tcp', t('metric.tcp'), 'var(--chart-1)', (p) => p.tcp), s('udp', t('metric.udp'), 'var(--chart-2)', (p) => p.udp)]}
        />
      </ChartCard>
      <ChartCard title={`${t('metric.load')} · ${t('metric.process')}`} value={last ? `${formatNumber(last.load1)} · ${last.process}` : undefined}>
        <HistoryChart points={points} hours={hours} format={(v) => formatNumber(v, 1)} series={[s('load', t('metric.load'), 'var(--chart-1)', (p) => p.load1)]} />
      </ChartCard>
    </div>
  )
}

function PingChart({ data, hours }: { data: PingData; hours: number }) {
  const { t } = useTranslation()
  const fmt = useTimeFormats(hours)
  const [hidden, setHidden] = useState<Set<number>>(new Set())
  const [peakCut, setPeakCut] = useState(false)

  const baseRows = useMemo(() => buildPingRows(data.points), [data.points])
  const rows = useMemo(() => (peakCut ? cutPingPeaks(baseRows) : baseRows), [baseRows, peakCut])

  return (
    <Card className="p-4">
      <div className="-mt-1 mb-2 flex items-center justify-end">
        <Button size="sm" variant={peakCut ? 'primary' : 'outline'} aria-pressed={peakCut} onClick={() => setPeakCut((v) => !v)}>
          {t('node.peakCut')}
        </Button>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={rows} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} strokeDasharray="2 4" />
          <XAxis dataKey="t" tickFormatter={(v: number) => fmt.axis(v)} tick={{ fontSize: 10, fill: 'var(--muted)' }} tickLine={false} minTickGap={30} />
          <YAxis width={50} tick={{ fontSize: 10, fill: 'var(--muted)' }} tickLine={false} axisLine={false} />
          <ChartTooltip
            cursor={{ stroke: 'var(--line-strong)', strokeDasharray: '3 3' }}
            wrapperStyle={{ outline: 'none' }}
            content={<ChartTip format={(v) => `${formatNumber(v, 0)} ms`} labelFormat={(v) => fmt.tooltip(Number(v))} />}
          />
          {data.tasks
            .filter((task) => !hidden.has(task.id))
            .map((task) => (
              <Line
                key={task.id}
                dataKey={String(task.id)}
                name={task.name}
                type="monotone"
                stroke={pingColor(data.tasks.indexOf(task))}
                strokeWidth={1.5}
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
            ))}
        </LineChart>
      </ResponsiveContainer>
      <ul className="mt-4 divide-y divide-line/70 border-t border-line/70">
        {data.tasks.map((task) => (
          <li key={task.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2 text-[12px]">
            <label htmlFor={`ping-task-${task.id}`} className="inline-flex cursor-pointer items-center gap-2.5">
              <Checkbox
                id={`ping-task-${task.id}`}
                checked={!hidden.has(task.id)}
                onCheckedChange={() =>
                  setHidden((h) => {
                    const next = new Set(h)
                    if (next.has(task.id)) next.delete(task.id)
                    else next.add(task.id)
                    return next
                  })
                }
              />
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="inline-block size-2 shrink-0 rounded-full" style={{ background: pingColor(data.tasks.indexOf(task)) }} />
                {task.name}
              </span>
            </label>
            <span className="num ml-auto text-muted">{t('node.avg')} {formatNumber(task.avg, 1)} ms</span>
            <span className="num text-muted">{t('node.min')} {formatNumber(task.min, 0)}</span>
            <span className="num text-muted">{t('node.max')} {formatNumber(task.max, 0)}</span>
            <span className={`num ${task.loss > 5 ? 'text-danger' : 'text-muted'}`}>{t('node.loss')} {formatNumber(task.loss, 1)}%</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function ChartSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <Card key={i} className="p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <Skeleton className="h-3 w-20 rounded-full" />
            <Skeleton className="h-3 w-24 rounded-full" />
          </div>
          <Skeleton className="h-[170px] w-full rounded-xl" />
        </Card>
      ))}
    </div>
  )
}

export function NodeCharts({ node, snap }: { node: NodeInfo; snap?: Snapshot }) {
  const { t } = useTranslation()
  const recordHours = useStore((s) => s.site?.recordHours ?? 0)
  const [range, setRange] = useState(0)
  const liveVersion = useStore((s) => (range === 0 ? s.liveVersion : -1))
  const ranges = adapter.historyRanges.filter((h) => h === 0 || h <= Math.max(recordHours, 1))
  const pingRanges = adapter.target === 'nezha' ? [24] : ranges.filter((h) => h > 0)
  const [tab, setTab] = useState<Tab>('load')
  const tabs: Tab[] = ['load']
  if (adapter.capabilities.ping) tabs.push('ping')
  if (adapter.capabilities.onlineHistory && adapter.loadOnlineHistory) tabs.push('online')
  const [pingRange, setPingRange] = useState(pingRanges.includes(24) ? 24 : (pingRanges[0] ?? 24))
  const [history, setHistory] = useState<{ key: string; points: HistoryPoint[] } | null>(null)
  const [ping, setPing] = useState<{ key: string; data: PingData } | null>(null)
  const [error, setError] = useState(false)
  const [nonce, setNonce] = useState(0)

  const historyKey = `${node.id}:${range}:${nonce}`
  const pingKey = `${node.id}:${pingRange}:${nonce}`

  useEffect(() => {
    if (tab !== 'load' || range === 0) return
    let cancelled = false
    setError(false)
    adapter
      .loadHistory(node.id, range)
      .then((points) => !cancelled && setHistory({ key: historyKey, points }))
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
  }, [tab, range, node.id, historyKey])

  useEffect(() => {
    if (tab !== 'ping' || !adapter.capabilities.ping) return
    let cancelled = false
    setError(false)
    adapter
      .loadPing(node.id, pingRange)
      .then((data) => !cancelled && setPing({ key: pingKey, data }))
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
  }, [tab, pingRange, node.id, pingKey])

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const live = useMemo(() => [...getLive(node.id)], [node.id, liveVersion])
  const points = range === 0 ? live : history?.key === historyKey ? history.points : null
  const pingData = ping?.key === pingKey ? ping.data : null
  const rangeLabel = (h: number) => (h === 0 ? t('node.rangeLive') : h < 24 ? t('node.rangeHours', { count: h }) : t('node.rangeDays', { count: h / 24 }))
  const activeRanges = tab === 'load' ? ranges : tab === 'ping' ? pingRanges : []
  const activeRange = tab === 'load' ? range : tab === 'ping' ? pingRange : -1

  const onChangeRange = (h: number) => (tab === 'load' ? setRange(h) : setPingRange(h))

  return (
    <section className="mt-16">
      <Tabs
        value={tab}
        onValueChange={(next) => {
          setTab(next as Tab)
          setError(false)
        }}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h2 className="mr-auto text-[24px] font-light tracking-[-0.02em]">{t('node.charts')}</h2>
          {tabs.length > 1 && (
            <TabsList aria-label={t('node.charts')}>
              {tabs.map((k) => (
                <TabsTrigger key={k} value={k}>
                  {t(k === 'load' ? 'node.tabLoad' : k === 'ping' ? 'node.tabPing' : 'node.tabOnline')}
                </TabsTrigger>
              ))}
            </TabsList>
          )}
          {activeRanges.length > 1 && (
            <Segmented
              ariaLabel={t('node.range')}
              value={activeRange}
              onChange={(v) => onChangeRange(Number(v))}
              options={activeRanges.map((h) => ({ label: rangeLabel(h), value: h }))}
            />
          )}
          {((tab === 'load' && range > 0) || tab === 'ping') && (
            <Button variant="outline" size="icon-sm" aria-label={t('node.refresh')} onClick={() => setNonce((n) => n + 1)}>
              <RefreshCw className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
            </Button>
          )}
        </div>

        {tab === 'load' && range === 0 && !adapter.capabilities.history && (
          <p className="mt-3 text-[13px] text-muted">{t('node.liveOnly')}</p>
        )}

        <TabsContent value="load" className="mt-4 focus-visible:outline-none">
          {error ? (
            <Empty description={t('app.loadError')} className="py-16" />
          ) : points === null ? (
            <ChartSkeleton />
          ) : points.length < 2 && range > 0 ? (
            <Empty description={t('node.noHistory')} className="py-16" />
          ) : (
            <LoadCharts node={node} points={points} hours={range || 0.25} snap={snap} />
          )}
        </TabsContent>
        <TabsContent value="ping" className="mt-4 focus-visible:outline-none">
          {error ? (
            <Empty description={t('app.loadError')} className="py-16" />
          ) : pingData === null ? (
            <ChartSkeleton />
          ) : pingData.tasks.length === 0 ? (
            <Empty description={t('node.noPing')} className="py-16" />
          ) : (
            <PingChart data={pingData} hours={pingRange} />
          )}
        </TabsContent>
        <TabsContent value="online" className="mt-4 focus-visible:outline-none">
          <OnlineHistory nodeId={node.id} />
        </TabsContent>
      </Tabs>
    </section>
  )
}
