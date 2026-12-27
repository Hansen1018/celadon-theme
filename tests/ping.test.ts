import { describe, expect, it } from 'vitest'
import { buildPingRows } from '../src/core/ping'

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
