import { useTranslation } from 'react-i18next'
import { Card, Skeleton } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons'
import { Link } from '@/app/router'
import { adapter, useStore } from '@/app/store'
import type { NodeInfo, Snapshot } from '@/core/model'
import { formatPercent, ratio, splitBytes, trafficUsed } from '@/core/format'
import { nodeCondition } from '@/core/condition'
import { stripFlag } from '@/core/region'
import { Bytes, Percent, RegionTag, Speed, StatusDot, useBilling, useUptime, useRelativeTime } from './atoms'
import { levelFor, ReadingBar } from './meters'
import { OsGlyph } from './OsGlyph'

const osShort = (os: string) =>
  os
    .replace(/GNU\/Linux\s*/i, '')
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .trim()

function usedOfTotal(used: number, total: number) {
  if (total <= 0) return `${splitBytes(used, 0).value} ${splitBytes(used, 0).unit}`
  const t = splitBytes(total, 0)
  const full = splitBytes(total, 6).value
  const scale = total / Number(full)
  const v = used / scale
  return `${!Number.isFinite(v) || v <= 0 ? '0' : v.toFixed(v < 1 ? 2 : v < 10 ? 1 : 0)} / ${t.value} ${t.unit}`
}

export function ConditionNote({ kind, lastSeen }: { kind: string; lastSeen: number | null }) {
  const { t } = useTranslation()
  const relative = useRelativeTime()
  const time = lastSeen ? relative(lastSeen) : ''
  const text =
    kind === 'never'
      ? t('status.noReports')
      : !time
        ? t('status.offline')
        : kind === 'stale'
          ? t('status.reportedAt', { time })
          : t('status.offlineSince', { time })
  const tone = kind === 'recent' || kind === 'stale' ? 'text-warn' : kind === 'offline' ? 'text-danger' : 'text-muted'
  return <span className={`truncate ${tone}`}>{text}</span>
}

/** A node as its own block: identity, three readings, speed/traffic, then one line of the rest. */
export function NodeCard({ node, snap, pending }: { node: NodeInfo; snap?: Snapshot; pending?: boolean }) {
  const { t } = useTranslation()
  const uptime = useUptime()
  const billing = useBilling()
  const showBilling = useStore((s) => s.settings.showBilling)

  const cond = nodeCondition(node, snap, Date.now(), !pending)
  const online = Boolean(snap?.online)
  const shown = online || (!pending && cond.readings && cond.kind !== 'never')
  const memTotal = snap?.memTotal || node.memTotal
  const diskTotal = snap?.diskTotal || node.diskTotal
  const cpu = shown ? (snap?.cpu ?? 0) : 0
  const memPct = shown ? ratio(snap?.memUsed ?? 0, memTotal) : 0
  const diskPct = shown ? ratio(snap?.diskUsed ?? 0, diskTotal) : 0
  const used = snap ? trafficUsed(node.trafficLimitType, snap.totalUp, snap.totalDown) : 0
  const quota = node.trafficLimit > 0 && snap ? ratio(used, node.trafficLimit) : null
  const price = showBilling ? billing.price(node) : ''
  const expiry = showBilling ? billing.expiry(node) : null
  const spec = [osShort(node.os), node.cpuCores ? t('metric.cores', { count: node.cpuCores }) : '', memTotal ? `${splitBytes(memTotal, 0).value} ${splitBytes(memTotal, 0).unit}` : '']
    .filter(Boolean)
    .join(' · ')

  return (
    <Link href={adapter.nodePath(node.id)} className="block">
      <Card hoverable className="node-card h-full" styles={{ body: { padding: 20 } }}>
        <div className="flex items-start gap-3">
          <StatusDot online={online} pending={pending || cond.kind === 'never'} className="mt-[7px]" />
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2">
              <OsGlyph os={node.os} tile={20} size={13} />
              <span className="truncate text-[16px] font-medium tracking-[-0.01em]">{stripFlag(node.name)}</span>
            </div>
            <span className="mt-1 block truncate text-[12px] text-muted">{spec || '—'}</span>
          </div>
          <RegionTag code={node.region} />
        </div>

        {!shown ? (
          <div className="mt-5">
            <Skeleton active title={false} paragraph={{ rows: 4 }} />
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-3 gap-4">
              <div className="min-w-0">
                <div className="text-[12px] text-muted">{t('metric.cpu')}</div>
                <div className="num text-[22px] font-light leading-7">
                  <Percent value={cpu} />
                </div>
                <ReadingBar className="mt-1" percent={cpu} level={levelFor('cpu', cpu)} steps={12} />
                <div className="num mt-1 text-[11px] text-muted">
                  {t('metric.load')} {snap!.load1.toFixed(2)}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[12px] text-muted">{t('metric.memory')}</div>
                <div className="num text-[22px] font-light leading-7">
                  <Percent value={memPct} />
                </div>
                <ReadingBar className="mt-1" percent={memPct} level={levelFor('memory', memPct)} steps={12} />
                <div className="num mt-1 text-[11px] text-muted">{usedOfTotal(snap!.memUsed, memTotal)}</div>
              </div>
              <div className="min-w-0">
                <div className="text-[12px] text-muted">{t('metric.disk')}</div>
                <div className="num text-[22px] font-light leading-7">
                  <Percent value={diskPct} />
                </div>
                <ReadingBar className="mt-1" percent={diskPct} level={levelFor('disk', diskPct)} steps={12} />
                <div className="num mt-1 text-[11px] text-muted">{usedOfTotal(snap!.diskUsed, diskTotal)}</div>
              </div>
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <div className="text-[12px] text-muted">{t('node.speed')}</div>
              <div className="grid grid-cols-2 gap-3 text-[20px] leading-6 font-light tracking-[-0.02em]">
                <span className="flex min-w-0 items-center gap-1.5">
                  <ArrowUpOutlined className="text-muted" aria-hidden />
                  <Speed value={snap!.netUp} />
                </span>
                <span className="flex min-w-0 items-center gap-1.5">
                  <ArrowDownOutlined className="text-muted" aria-hidden />
                  <Speed value={snap!.netDown} />
                </span>
              </div>
              <div className="mt-1 flex min-w-0 items-center gap-1 text-[13px] leading-5 whitespace-nowrap">
                <span className="min-w-0 truncate text-muted">{t('metric.traffic')}</span>
                <ArrowUpOutlined className="text-muted" aria-hidden />
                <Bytes value={snap!.totalUp} />
                <span className="text-muted">·</span>
                <ArrowDownOutlined className="text-muted" aria-hidden />
                <Bytes value={snap!.totalDown} />
                {quota !== null && (
                  <span className={`num ml-auto shrink-0 ${quota >= 95 ? 'text-danger' : quota >= 80 ? 'text-warn' : 'text-muted'}`}>
                    {formatPercent(quota)}%
                  </span>
                )}
              </div>
            </div>
          </>
        )}

        <div className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-[12px] text-muted">
          {pending ? (
            <span className="skeleton h-3 flex-1" aria-hidden="true" />
          ) : cond.kind === 'online' ? (
            <span className="truncate">
              {t('metric.uptime')} <span className="num text-ink">{uptime(snap!.uptime)}</span>
            </span>
          ) : (
            <ConditionNote kind={cond.kind} lastSeen={cond.lastSeen} />
          )}
          {cond.kind === 'online' && price && (
            <>
              <span className="text-faint">·</span>
              <span className="num shrink-0">{price}</span>
            </>
          )}
          {cond.kind === 'online' && expiry && (
            <>
              <span className="text-faint">·</span>
              <span className={`shrink-0 ${expiry.level === 'danger' ? 'text-danger' : expiry.level === 'warn' ? 'text-warn' : ''}`}>
                {expiry.text}
              </span>
            </>
          )}
        </div>
      </Card>
    </Link>
  )
}
