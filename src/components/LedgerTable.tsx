import { useTranslation } from 'react-i18next'
import { Table, type TableColumnsType } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons'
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

export interface LedgerRow {
  node: NodeInfo
  snap?: Snapshot
  pending?: boolean
}

export function LedgerTable({ rows, density }: { rows: LedgerRow[]; density: 'comfortable' | 'compact' }) {
  const { t } = useTranslation()
  const uptime = useUptime()
  const billing = useBilling()
  const showBilling = useStore((s) => s.settings.showBilling)

  const columns: TableColumnsType<LedgerRow> = [
    {
      key: 'node',
      title: t('sort.name'),
      width: 280,
      render: (_, r) => (
        <div className="flex min-w-0 items-center gap-2">
          <StatusDot online={Boolean(r.snap?.online)} pending={r.pending || nodeCondition(r.node, r.snap, Date.now(), !r.pending).kind === 'never'} />
          <OsGlyph os={r.node.os} tile={20} size={13} />
          <div className="min-w-0">
            <Link href={adapter.nodePath(r.node.id)} className="block truncate text-[14px] font-medium text-ink" onClick={(e) => e.stopPropagation()}>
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
      width: 120,
      render: (_, r) => {
        const v = r.snap?.online ? r.snap.cpu : 0
        return (
          <div className="min-w-0">
            <span className="num text-[14px]">{formatPercent(v)}%</span>
            <ReadingBar percent={v} level={levelFor('cpu', v)} className="mt-1" />
            <div className="num text-[11px] text-muted">{t('metric.load')} {r.snap?.load1.toFixed(2) ?? '0.00'}</div>
          </div>
        )
      },
    },
    {
      key: 'memory',
      title: t('metric.memory'),
      width: 120,
      render: (_, r) => {
        const total = r.snap?.memTotal || r.node.memTotal
        const v = r.snap ? ratio(r.snap.memUsed, total) : 0
        return (
          <div className="min-w-0">
            <span className="num text-[14px]">{formatPercent(v)}%</span>
            <ReadingBar percent={v} level={levelFor('memory', v)} className="mt-1" />
            <div className="num text-[11px] text-muted">{splitBytes(r.snap?.memUsed ?? 0, 0).value} / {splitBytes(total, 0).value} {splitBytes(total, 0).unit}</div>
          </div>
        )
      },
    },
    {
      key: 'disk',
      title: t('metric.disk'),
      width: 120,
      render: (_, r) => {
        const total = r.snap?.diskTotal || r.node.diskTotal
        const v = r.snap ? ratio(r.snap.diskUsed, total) : 0
        return (
          <div className="min-w-0">
            <span className="num text-[14px]">{formatPercent(v)}%</span>
            <ReadingBar percent={v} level={levelFor('disk', v)} className="mt-1" />
            <div className="num text-[11px] text-muted">{splitBytes(r.snap?.diskUsed ?? 0, 0).value} / {splitBytes(total, 0).value} {splitBytes(total, 0).unit}</div>
          </div>
        )
      },
    },
    {
      key: 'network',
      title: t('metric.network'),
      width: 170,
      render: (_, r) => (
        <div className="flex flex-col gap-0.5 text-[12px]">
          <span className="flex items-center gap-1">
            <ArrowUpOutlined className="text-muted" aria-hidden />
            <Speed value={r.snap?.netUp ?? 0} />
          </span>
          <span className="flex items-center gap-1">
            <ArrowDownOutlined className="text-muted" aria-hidden />
            <Speed value={r.snap?.netDown ?? 0} />
          </span>
        </div>
      ),
    },
    {
      key: 'traffic',
      title: t('metric.traffic'),
      width: 150,
      render: (_, r) => {
        const used = r.snap ? trafficUsed(r.node.trafficLimitType, r.snap.totalUp, r.snap.totalDown) : 0
        const quota = r.node.trafficLimit > 0 && r.snap ? ratio(used, r.node.trafficLimit) : null
        return (
          <div className="min-w-0 text-[12px]">
            <div className="num">↑ <Bytes value={r.snap?.totalUp ?? 0} /></div>
            <div className="num">↓ <Bytes value={r.snap?.totalDown ?? 0} /></div>
            {quota !== null && <div className={`num text-[11px] ${quota >= 95 ? 'text-danger' : quota >= 80 ? 'text-warn' : 'text-muted'}`}>{formatPercent(quota)}%</div>}
          </div>
        )
      },
    },
    {
      key: 'uptime',
      title: t('metric.uptime'),
      width: 130,
      render: (_, r) => {
        const cond = nodeCondition(r.node, r.snap, Date.now(), !r.pending)
        if (r.pending) return <span className="skeleton inline-block h-3 w-16" aria-hidden="true" />
        if (cond.kind === 'online') return <span className="num text-[13px]">{uptime(r.snap!.uptime)}</span>
        return <ConditionNote kind={cond.kind} lastSeen={cond.lastSeen} />
      },
    },
    ...(showBilling
      ? [
          {
            key: 'price',
            title: t('metric.price'),
            width: 120,
            render: (_: unknown, r: LedgerRow) => {
              const price = billing.price(r.node)
              const expiry = billing.expiry(r.node)
              return (
                <div className="text-[12px]">
                  <div className="num">{price || '—'}</div>
                  {expiry && (
                    <div className={expiry.level === 'danger' ? 'text-danger' : expiry.level === 'warn' ? 'text-warn' : 'text-muted'}>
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

  return (
    <Table<LedgerRow>
      rowKey={(r) => r.node.id}
      columns={columns}
      dataSource={rows}
      pagination={false}
      size={density === 'compact' ? 'small' : 'middle'}
      scroll={{ x: 1000 }}
      rowClassName={() => 'ledger-row'}
      onRow={(r) => ({
        onClick: () => navigate(adapter.nodePath(r.node.id)),
        style: { cursor: 'pointer' },
      })}
    />
  )
}
