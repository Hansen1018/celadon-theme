import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  costCurrency,
  currencyCode,
  DEFAULT_COST_RATE_API_URL,
  parseExchangeRates,
  toUsd,
  totalMonthlyCost,
  type ExchangeRates,
} from '../src/core/cost'
import { isRateCacheFresh, loadDailyRates, RATE_CACHE_KEY, RATE_MAX_AGE_MS, readRateCache } from '../src/core/rates'
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/core/settings'

function memoryStorage(): Storage {
  const items = new Map<string, string>()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
    clear: () => items.clear(),
    key: (index) => [...items.keys()][index] ?? null,
    get length() {
      return items.size
    },
  }
}

const rates: ExchangeRates = { USD: 1, CNY: 6.7, EUR: 0.93 }

describe('monthly cost currency', () => {
  it('reads Chinese locales in CNY and everything else in USD', () => {
    expect(costCurrency('zh-CN')).toBe('CNY')
    expect(costCurrency('zh-TW')).toBe('CNY')
    expect(costCurrency('en')).toBe('USD')
    expect(costCurrency('ja')).toBe('USD')
  })

  it('reads currency symbols and codes', () => {
    expect(currencyCode('$')).toBe('USD')
    expect(currencyCode('¥')).toBe('CNY')
    expect(currencyCode('€')).toBe('EUR')
    expect(currencyCode('CNY')).toBe('CNY')
    expect(currencyCode('unknown')).toBeNull()
  })

  it('converts currency symbols and codes to USD with the supplied rates', () => {
    expect(toUsd(1, '$', rates)).toBe(1)
    expect(toUsd(1, 'USD', rates)).toBe(1)
    expect(toUsd(6.7, '¥', rates)).toBeCloseTo(1)
    expect(toUsd(6.7, 'CNY', rates)).toBeCloseTo(1)
    expect(toUsd(1, '€', rates)).toBeCloseTo(1 / 0.93)
    expect(toUsd(1, 'unknown', rates)).toBe(1)
  })

  it('totals mixed currencies in the reader currency', () => {
    const costs = [
      { amount: 10, currency: '$' },
      { amount: 6.7, currency: '¥' },
    ]
    expect(totalMonthlyCost(costs, 'USD', rates)).toBeCloseTo(11)
    expect(totalMonthlyCost(costs, 'CNY', rates)).toBeCloseTo(11 * 6.7)
  })

  it('parses the v2 array and v1 object exchange-rate payloads', () => {
    expect(
      parseExchangeRates([
        { date: '2026-12-27', base: 'USD', quote: 'CNY', rate: 6.6864 },
        { date: '2026-12-27', base: 'USD', quote: 'EUR', rate: 0.93499 },
        { date: '2026-12-27', base: 'USD', quote: 'AAVE', rate: 0.01 },
      ]),
    ).toEqual({ USD: 1, CNY: 6.6864, EUR: 0.93499 })
    expect(parseExchangeRates({ base: 'USD', rates: { CNY: 6.7 } })).toEqual({ USD: 1, CNY: 6.7 })
    expect(parseExchangeRates([])).toBeNull()
    expect(parseExchangeRates({ base: 'EUR', rates: { CNY: 6.7 } })).toBeNull()
  })

  it('declares the costRateApiUrl setting with its manifest default', () => {
    expect(DEFAULT_SETTINGS.costRateApiUrl).toBe(DEFAULT_COST_RATE_API_URL)
    expect(normalizeSettings({}).costRateApiUrl).toBe(DEFAULT_COST_RATE_API_URL)
    expect(normalizeSettings({ costRateApiUrl: '  https://rates.test  ' }).costRateApiUrl).toBe('https://rates.test')
    expect('usdCnyRate' in DEFAULT_SETTINGS).toBe(false)
  })
})

describe('daily exchange-rate cache', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
  })

  it('is fresh for less than 24 hours', () => {
    expect(isRateCacheFresh({ at: 1_000, rates }, 1_000 + RATE_MAX_AGE_MS - 1)).toBe(true)
    expect(isRateCacheFresh({ at: 1_000, rates }, 1_000 + RATE_MAX_AGE_MS)).toBe(false)
  })

  it('fetches once, caches for a day and then fetches again', async () => {
    const payload = [{ base: 'USD', quote: 'CNY', rate: 6.7 }]
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => payload })
    vi.stubGlobal('fetch', fetchMock)

    const first = await loadDailyRates('https://rates.test', 1_000)
    expect(first.CNY).toBe(6.7)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(readRateCache()?.at).toBe(1_000)
    expect(JSON.parse(localStorage.getItem(RATE_CACHE_KEY) ?? '{}').rates.CNY).toBe(6.7)

    await loadDailyRates('https://rates.test', 1_000 + RATE_MAX_AGE_MS - 1)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await loadDailyRates('https://rates.test', 1_000 + RATE_MAX_AGE_MS)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('keeps the old cache when a daily refresh fails', async () => {
    localStorage.setItem(RATE_CACHE_KEY, JSON.stringify({ at: 1_000, rates }))
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'))
    vi.stubGlobal('fetch', fetchMock)

    const next = await loadDailyRates('https://rates.test', 1_000 + RATE_MAX_AGE_MS)
    expect(next).toEqual(rates)
  })
})
