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

/**
 * Peak cut: clamp each task's outliers at its own 95th percentile. The spikes that
 * stretch the Y axis are cut without hiding the shape of the rest of the line.
 */
export function cutPingPeaks(rows: readonly PingChartRow[]): PingChartRow[] {
  const out = rows.map((row) => ({ ...row }))
  const keys = new Set<string>()
  for (const row of out) {
    for (const key of Object.keys(row)) if (key !== 't') keys.add(key)
  }
  for (const key of keys) {
    const values = out
      .map((row) => row[key])
      .filter((v): v is number => typeof v === 'number' && v > 0)
      .sort((a, b) => a - b)
    if (values.length < 4) continue
    const cap = values[Math.floor((values.length - 1) * 0.95)]
    for (const row of out) {
      const v = row[key]
      if (typeof v === 'number' && v > cap) row[key] = cap
    }
  }
  return out
}

/** A unique, theme-neutral hue for every latency series (golden-angle spacing). */
export function pingColor(index: number): string {
  const hue = (index * 137.508 + 190) % 360
  return `hsl(${hue.toFixed(1)} 62% ${index % 2 === 0 ? 46 : 58}%)`
}
