import { Progress } from 'antd'
import { formatPercent } from '@/core/format'

export type Level = 'good' | 'warn' | 'danger'

/**
 * Green (good) needs no action, yellow (warn) needs attention, red (danger) needs handling.
 * Warn/danger thresholds are CPU 50/85%, memory 70/90%, and disk 80/92%.
 */
export const levelFor = (kind: 'cpu' | 'memory' | 'disk', percent: number): Level => {
  const [warn, danger] = kind === 'cpu' ? [50, 85] : kind === 'memory' ? [70, 90] : [80, 92]
  const shown = Number(formatPercent(percent))
  return shown >= danger ? 'danger' : shown >= warn ? 'warn' : 'good'
}

const LEVEL_COLOR: Record<Level, string> = {
  good: 'var(--good)',
  warn: 'var(--warn-fill)',
  danger: 'var(--danger)',
}

/**
 * A reading's usage bar. Ant Design's Progress supplies the track, accessibility and the
 * optional `steps` cells (one per CPU core or a fixed ten-block scale on the node page).
 */
export function ReadingBar({
  percent,
  level = 'good',
  steps,
  className = '',
}: {
  percent: number
  level?: Level
  steps?: number
  className?: string
}) {
  return (
    <Progress
      className={`reading-bar ${className}`}
      percent={Math.min(100, Math.max(0, percent))}
      showInfo={false}
      strokeColor={LEVEL_COLOR[level]}
      railColor="var(--wash)"
      steps={steps}
      size="small"
    />
  )
}
