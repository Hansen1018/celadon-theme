import { describe, expect, it } from 'vitest'
import { buildPingRows, cutPingPeaks, pingColor } from '../src/core/ping'

describe('buildPingRows', () => {
  it('pivots Nezha time-sorted points into one continuous row per timestamp', () => {
    const rows = buildPingRows([
      { at: 1000, task: 7, value: 10 },
      { at: 1000, task: 8, value: 5 },
      { at: 2000, task: 7, value: 20 },
      { at: 2000, task: 8, value: 15 },
      { at: 3000, task: 7, value: -1 },
    ])

    expect(rows).toEqual([
      { t: 1000, '7': 10, '8': 5 },
      { t: 2000, '7': 20, '8': 15 },
      { t: 3000, '7': null },
    ])
  })

  it('sorts pivoted rows by time even when the points arrive out of order', () => {
    const rows = buildPingRows([
      { at: 2000, task: 1, value: 20 },
      { at: 1000, task: 1, value: 10 },
    ])
    expect(rows.map((row) => row.t)).toEqual([1000, 2000])
  })
})

describe('cutPingPeaks', () => {
  it('clamps a task spike at its own 95th percentile without touching the rest', () => {
    const rows = buildPingRows([
      ...Array.from({ length: 20 }, (_, i) => ({ at: i * 1000, task: 1, value: 10 + (i % 4) })),
      { at: 20_000, task: 1, value: 5000 },
    ])
    const cut = cutPingPeaks(rows)

    expect(cut[cut.length - 1]['1']).toBe(13)
    expect(cut[0]['1']).toBe(10)
    expect(rows[rows.length - 1]['1']).toBe(5000)
  })

  it('leaves a series with too few points alone', () => {
    const rows = buildPingRows([
      { at: 1000, task: 1, value: 10 },
      { at: 2000, task: 1, value: 5000 },
    ])
    expect(cutPingPeaks(rows)).toEqual(rows)
  })
})

describe('pingColor', () => {
  it('gives every task a different colour, even past the old four-colour palette', () => {
    const colors = Array.from({ length: 100 }, (_, i) => pingColor(i))
    expect(new Set(colors).size).toBe(colors.length)
  })
})
