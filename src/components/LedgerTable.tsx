import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { Link, navigate } from '@/app/router'
import { adapter, useStore } from '@/app/store'
import type { NodeInfo, Snapshot } from '@/core/model'
import { formatPercent, ratio, splitBytes, trafficUsed } from '@/core/format'
import { nodeCondition } from '@/core/condition'
import { stripFlag } from '@/core/region'
import { Bytes, RegionTag, Speed, StatusDot, useBilling, useUptime } from './atoms'
import { levelFor, ReadingBar } from './meters'
import { OsGlyph } from './OsGlyph'
import { ConditionNote } from './NodeCard'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/components/ui/utils'

export interface LedgerRow {
  node: NodeInfo
  snap?: Snapshot
  pending?: boolean
}

export type LedgerSortKey = 'default' | 'name' | 'cpu' | 'memory' | 'network' | 'traffic' | 'uptime' | 'expiry'

interface Column {
  key: string
  title: string
  width: number
  sortKey?: LedgerSortKey
  render: (row: LedgerRow) => ReactNode
}

function SortableTitle({
  children,
  sortKey,
  active,
  desc,
  onSort,
}: {
  children: ReactNode
  sortKey?: LedgerSortKey
  active: boolean
  desc: boolean
  onSort?: (key: LedgerSortKey) => void
}) {
  if (!sortKey || !onSort) return <>{children}</>
  return (
    <button
      type="button"
      onClick={() => onSort(sortKey)}
      className="group/sort inline-flex items-center gap-1.5 rounded-sm text-inherit transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
      <span className="text-faint transition-colors group-hover/sort:text-muted" aria-hidden="true">
        {active ? (
          desc ? (
            <ArrowDown className="size-3" />
          ) : (
            <ArrowUp className="size-3" />
          )
        ) : (
          <ArrowUpDown className="size-3 opacity-45 transition-opacity group-hover/sort:opacity-100" />
        )}
      </span>
    </button>
  )
}

export function LedgerTable({
  rows,
  density,
  sortKey = 'default',
  sortDesc = false,
  onSort,
}: {
  rows: LedgerRow[]
  density: 'comfortable' | 'compact'
  sortKey?: LedgerSortKey
  sortDesc?: boolean
  onSort?: (key: LedgerSortKey) => void
}) {
  const { t } = useTranslation()
  const uptime = useUptime()
  const billing = useBilling()
  const showBilling = useStore((s) => s.settings.showBilling)

  if (rows.length === 0) {
    return <Empty description={t('toolbar.empty')} className="mt-4" />
  }

  const columns: Column[] = [
    {
      key: 'node',
      title: t('sort.name'),
      width: 270,
      sortKey: 'name',
      render: (r) => (
        <div className="flex min-w-0 items-center gap-2">
          <StatusDot online={Boolean(r.snap?.online)} pending={r.pending || nodeCondition(r.node, r.snap, Date.now(), !r.pending).kind === 'never'} />
          <OsGlyph os={r.node.os} tile={20} size={13} />
          <div className="min-w-0">
            <Link
              href={adapter.nodePath(r.node.id)}
              className="block truncate rounded-sm text-[14px] font-medium text-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={(e) => e.stopPropagation()}
            >
              {stripFlag(r.node.name)}
            </Link>
            <div className="truncate text-[11px] text-muted">{r.node.os || '—'}</div>
          </div>
          <RegionTag code={r.node.region} />
        </div>
      ),
    },
    {
      key: 'cpu',
      title: t('metric.cpu'),
      width: 118,
      sortKey: 'cpu',
      render: (r) => {
        const v = r.snap?.online ? r.snap.cpu : 0
        return (
          <div className="min-w-0">
            <span className="num text-[14px]">{formatPercent(v)}%</span>
            <ReadingBar percent={v} level={levelFor('cpu', v)} className="mt-1.5" />
            <div className="num mt-1 text-[11px] text-muted">{t('metric.load')} {r.snap?.load1.toFixed(2) ?? '0.00'}</div>
          </div>
        )
      },
    },
    {
      key: 'memory',
      title: t('metric.memory'),
      width: 118,
      sortKey: 'memory',
      render: (r) => {
        const total = r.snap?.memTotal || r.node.memTotal
        const v = r.snap ? ratio(r.snap.memUsed, total) : 0
        return (
          <div className="min-w-0">
            <span className="num text-[14px]">{formatPercent(v)}%</span>
            <ReadingBar percent={v} level={levelFor('memory', v)} className="mt-1.5" />
            <div className="num mt-1 text-[11px] text-muted">{splitBytes(r.snap?.memUsed ?? 0, 0).value} / {splitBytes(total, 0).value} {splitBytes(total, 0).unit}</div>
          </div>
        )
      },
    },
    {
      key: 'disk',
      title: t('metric.disk'),
      width: 118,
      render: (r) => {
        const total = r.snap?.diskTotal || r.node.diskTotal
        const v = r.snap ? ratio(r.snap.diskUsed, total) : 0
        return (
          <div className="min-w-0">
            <span className="num text-[14px]">{formatPercent(v)}%</span>
            <ReadingBar percent={v} level={levelFor('disk', v)} className="mt-1.5" />
            <div className="num mt-1 text-[11px] text-muted">{splitBytes(r.snap?.diskUsed ?? 0, 0).value} / {splitBytes(total, 0).value} {splitBytes(total, 0).unit}</div>
          </div>
        )
      },
    },
    {
      key: 'network',
      title: t('metric.network'),
      width: 150,
      sortKey: 'network',
      render: (r) => (
        <div className="flex flex-col gap-1 text-[12px]">
          <span className="flex items-center gap-1">
            <ArrowUp className="size-3 text-muted" aria-hidden="true" />
            <Speed value={r.snap?.netUp ?? 0} />
          </span>
          <span className="flex items-center gap-1">
            <ArrowDown className="size-3 text-muted" aria-hidden="true" />
            <Speed value={r.snap?.netDown ?? 0} />
          </span>
        </div>
      ),
    },
    {
      key: 'traffic',
      title: t('metric.traffic'),
      width: 140,
      sortKey: 'traffic',
      render: (r) => {
        const used = r.snap ? trafficUsed(r.node.trafficLimitType, r.snap.totalUp, r.snap.totalDown) : 0
        const quota = r.node.trafficLimit > 0 && r.snap ? ratio(used, r.node.trafficLimit) : null
        return (
          <div className="min-w-0 text-[12px]">
            <div className="num">↑ <Bytes value={r.snap?.totalUp ?? 0} /></div>
            <div className="num">↓ <Bytes value={r.snap?.totalDown ?? 0} /></div>
            {quota !== null && <div className={cn('num mt-0.5 text-[11px]', quota >= 95 ? 'text-danger' : quota >= 80 ? 'text-warn' : 'text-muted')}>{formatPercent(quota)}%</div>}
          </div>
        )
      },
    },
    {
      key: 'uptime',
      title: t('metric.uptime'),
      width: 128,
      sortKey: 'uptime',
      render: (r) => {
        const cond = nodeCondition(r.node, r.snap, Date.now(), !r.pending)
        if (r.pending) return <span className="skeleton inline-block h-3 w-16" aria-hidden="true" />
        if (cond.kind === 'online') return <span className="num text-[13px]">{uptime(r.snap!.uptime)}</span>
        return (
          <span className="block truncate text-[12px]">
            <ConditionNote kind={cond.kind} lastSeen={cond.lastSeen} />
          </span>
        )
      },
    },
    ...(showBilling
      ? [
          {
            key: 'price',
            title: t('metric.price'),
            width: 118,
            sortKey: 'expiry' as const,
            render: (r: LedgerRow) => {
              const price = billing.price(r.node)
              const expiry = billing.expiry(r.node)
              return (
                <div className="text-[12px]">
                  <div className="num">{price || '—'}</div>
                  {expiry && (
                    <div className={expiry.level === 'danger' ? 'mt-0.5 text-danger' : expiry.level === 'warn' ? 'mt-0.5 text-warn' : 'mt-0.5 text-muted'}>
                      {expiry.text}
                    </div>
                  )}
                </div>
              )
            },
          },
        ]
      : []),
  ]

  const rowPadding = density === 'compact' ? 'py-2' : 'py-3.5'

  return (
    <Card className="overflow-hidden">
      <Table className="min-w-[1160px] table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((column) => (
              <TableHead
                key={column.key}
                style={{ width: column.width }}
                aria-sort={
                  column.sortKey && sortKey === column.sortKey
                    ? sortDesc
                      ? 'descending'
                      : 'ascending'
                    : undefined
                }
              >
                <SortableTitle
                  sortKey={column.sortKey}
                  active={sortKey === column.sortKey}
                  desc={sortDesc}
                  onSort={onSort}
                >
                  {column.title}
                </SortableTitle>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow
              key={r.node.id}
              tabIndex={0}
              onClick={() => navigate(adapter.nodePath(r.node.id))}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return
                if (event.key === 'Enter') navigate(adapter.nodePath(r.node.id))
              }}
              className={cn('ledger-row cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring', rowPadding)}
            >
              {columns.map((column) => (
                <TableCell key={column.key} className={rowPadding}>
                  {column.render(r)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}
