import type { PingPoint } from './model'

export type PingChartRow = { t: number } & Record<string, number | null>

/**
 * Recharts draws each task as a Line over one shared data array. Nezha returns its
 * points sorted by time, which interleaves the tasks (one task per row): every line
 * then sees a gap after every point and, with connectNulls off, nothing is drawn.
 * Pivot the points into one row per timestamp so every series is continuous.
 */
export function buildPingRows(points: readonly PingPoint[]): PingChartRow[] {
  const rows = new Map<number, PingChartRow>()
  for (const p of points) {
    let row = rows.get(p.at)
    if (!row) {
      row = { t: p.at }
      rows.set(p.at, row)
    }
    row[String(p.task)] = p.value >= 0 ? p.value : null
  }
  return [...rows.values()].sort((a, b) => a.t - b.t)
}
