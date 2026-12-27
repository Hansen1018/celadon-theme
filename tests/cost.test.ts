import { describe, expect, it } from 'vitest'
import { costCurrency, DEFAULT_USD_CNY_RATE, toUsd, totalMonthlyCost } from '../src/core/cost'
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/core/settings'

describe('monthly cost currency', () => {
  it('reads Chinese locales in CNY and everything else in USD', () => {
    expect(costCurrency('zh-CN')).toBe('CNY')
    expect(costCurrency('zh-TW')).toBe('CNY')
    expect(costCurrency('en')).toBe('USD')
    expect(costCurrency('ja')).toBe('USD')
  })

  it('converts currency symbols and codes to USD', () => {
    expect(toUsd(1, '$')).toBe(1)
    expect(toUsd(1, 'USD')).toBe(1)
    expect(toUsd(7.2, '¥')).toBeCloseTo(1)
    expect(toUsd(7.2, 'CNY')).toBeCloseTo(1)
    expect(toUsd(1, '€')).toBeCloseTo(1.08)
    expect(toUsd(1, 'unknown')).toBe(1)
  })

  it('totals mixed currencies in the reader currency', () => {
    const costs = [
      { amount: 10, currency: '$' },
      { amount: 7.2, currency: '¥' },
    ]
    expect(totalMonthlyCost(costs, 'USD')).toBeCloseTo(11)
    expect(totalMonthlyCost(costs, 'CNY')).toBeCloseTo(11 * DEFAULT_USD_CNY_RATE)
    expect(totalMonthlyCost(costs, 'CNY', 6.5)).toBeCloseTo(10 * 6.5 + 7.2)
  })

  it('normalises the usdCnyRate setting', () => {
    expect(DEFAULT_SETTINGS.usdCnyRate).toBe(7.2)
    expect(normalizeSettings({}).usdCnyRate).toBe(7.2)
    expect(normalizeSettings({ usdCnyRate: '6.9' }).usdCnyRate).toBe(6.9)
    expect(normalizeSettings({ usdCnyRate: 0 }).usdCnyRate).toBe(7.2)
    expect(normalizeSettings({ usdCnyRate: 'nope' }).usdCnyRate).toBe(7.2)
  })
})
