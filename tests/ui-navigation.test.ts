import { describe, expect, it } from 'vitest'
import { enabledIndex, filterOptions } from '@/components/ui/navigation'

const options = [
  { value: 'edge', label: 'Tokyo Edge', title: 'JP', disabled: false },
  { value: 'core', label: 'San Jose', title: 'US Core' },
  { value: 'lab', label: 'Home NAS', title: 'Lab', disabled: true },
  { value: 'mirror', label: 'Seoul Mirror', title: 'KR' },
]

describe('filterOptions', () => {
  it('returns all options for an empty query', () => {
    expect(filterOptions(options, '   ')).toEqual(options)
  })

  it('matches case-insensitive terms against label and title', () => {
    expect(filterOptions(options, 'tokyo').map((o) => o.value)).toEqual(['edge'])
    expect(filterOptions(options, 'jp').map((o) => o.value)).toEqual(['edge'])
    expect(filterOptions(options, 'seoul kr').map((o) => o.value)).toEqual(['mirror'])
    expect(filterOptions(options, 'core us').map((o) => o.value)).toEqual(['core'])
  })

  it('requires every term to match', () => {
    expect(filterOptions(options, 'tokyo core')).toEqual([])
  })
})

describe('enabledIndex', () => {
  it('wraps in both directions and skips disabled entries', () => {
    expect(enabledIndex(options, 4, 1)).toBe(0)
    expect(enabledIndex(options, -1, -1)).toBe(3)
    expect(enabledIndex(options, 2, 1)).toBe(3)
    expect(enabledIndex(options, 2, -1)).toBe(1)
    expect(enabledIndex(options, 3, 1)).toBe(3)
  })

  it('returns -1 when no option is enabled or the list is empty', () => {
    expect(enabledIndex([{ disabled: true }, { disabled: true }], 0, 1)).toBe(-1)
    expect(enabledIndex([], 0, 1)).toBe(-1)
  })
})
