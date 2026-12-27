/**
 * Currency helpers for the monthly-cost metric.
 *
 * Rates come from a daily exchange-rate fetch and are cached by `rates.ts`. These fallback
 * values are only used until the first fetch succeeds (or while offline).
 */
export type CostCurrency = 'USD' | 'CNY'

/** Units of a currency per 1 USD, e.g. CNY: 6.69. */
export type ExchangeRates = Record<string, number>

export const DEFAULT_COST_RATE_API_URL = 'https://api.frankfurter.dev/v2/rates?base=USD'

/** Last-resort values when there is neither a cached nor a fetched rate. */
export const FALLBACK_RATES: ExchangeRates = {
  USD: 1,
  CNY: 7.2,
  EUR: 0.93,
  GBP: 0.79,
  JPY: 149,
  HKD: 7.81,
  TWD: 32.3,
  KRW: 1370,
  SGD: 1.35,
  AUD: 1.54,
  CAD: 1.37,
  CHF: 0.88,
  RUB: 90.9,
  INR: 84,
}

const CURRENCY_CODES: Record<string, string> = {
  $: 'USD',
  'us$': 'USD',
  usd: 'USD',
  美元: 'USD',
  '¥': 'CNY',
  '￥': 'CNY',
  cny: 'CNY',
  rmb: 'CNY',
  cnh: 'CNY',
  元: 'CNY',
  人民币: 'CNY',
  人民幣: 'CNY',
  '€': 'EUR',
  eur: 'EUR',
  欧元: 'EUR',
  歐元: 'EUR',
  '£': 'GBP',
  gbp: 'GBP',
  英镑: 'GBP',
  英鎊: 'GBP',
  円: 'JPY',
  jpy: 'JPY',
  日元: 'JPY',
  'hk$': 'HKD',
  hkd: 'HKD',
  'nt$': 'TWD',
  twd: 'TWD',
  '₩': 'KRW',
  krw: 'KRW',
  's$': 'SGD',
  sgd: 'SGD',
  'a$': 'AUD',
  aud: 'AUD',
  'c$': 'CAD',
  cad: 'CAD',
  chf: 'CHF',
  '₽': 'RUB',
  rub: 'RUB',
  '₹': 'INR',
  inr: 'INR',
}

const normalise = (currency: string) => currency.trim().toLowerCase().replace(/\s+/g, '')

export function currencyCode(currency: string): string | null {
  const code = CURRENCY_CODES[normalise(currency)]
  if (code) return code
  const upper = currency.trim().toUpperCase()
  return /^[A-Z]{3}$/.test(upper) ? upper : null
}

/** One unit of `currency` in USD. Unknown currency codes are counted 1:1. */
export function toUsd(amount: number, currency: string, rates: ExchangeRates = FALLBACK_RATES): number {
  const code = currencyCode(currency)
  if (!code || code === 'USD') return amount
  const rate = rates[code]
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? amount / rate : amount
}

/** Chinese reads the total in CNY; every other locale reads it in USD. */
export function costCurrency(language: string): CostCurrency {
  return language.toLowerCase().startsWith('zh') ? 'CNY' : 'USD'
}

/** Sum monthly costs across currencies in the reader's currency. */
export function totalMonthlyCost(
  costs: readonly { amount: number; currency: string }[],
  target: CostCurrency,
  rates: ExchangeRates = FALLBACK_RATES,
): number {
  const usd = costs.reduce((sum, c) => sum + toUsd(c.amount, c.currency, rates), 0)
  if (target === 'USD') return usd
  return usd * (rates.CNY ?? FALLBACK_RATES.CNY)
}

/**
 * Turns a Frankfurter response into `{ CNY: 6.69, ... }` (units per USD).
 * Accepts the v2 array (`{base, quote, rate}`) and the v1 `{ rates: {...} }` shape.
 */
export function parseExchangeRates(payload: unknown): ExchangeRates | null {
  const out: ExchangeRates = { USD: 1 }
  let found = 0

  if (Array.isArray(payload)) {
    for (const item of payload) {
      if (!item || typeof item !== 'object') continue
      const row = item as Record<string, unknown>
      if (String(row.base ?? 'USD').toUpperCase() !== 'USD') continue
      const quote = String(row.quote ?? '').toUpperCase()
      const rate = Number(row.rate)
      if (/^[A-Z]{3}$/.test(quote) && Number.isFinite(rate) && rate > 0) {
        out[quote] = rate
        found++
      }
    }
  } else if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>
    if (String(obj.base ?? 'USD').toUpperCase() !== 'USD') return null
    const table = obj.rates
    if (table && typeof table === 'object') {
      for (const [quote, value] of Object.entries(table as Record<string, unknown>)) {
        const rate = Number(value)
        if (/^[A-Za-z]{3}$/.test(quote) && Number.isFinite(rate) && rate > 0) {
          out[quote.toUpperCase()] = rate
          found++
        }
      }
    }
  }

  return found > 0 ? out : null
}
