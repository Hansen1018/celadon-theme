/**
 * Currency helpers for the monthly-cost metric.
 *
 * Celadon makes no network requests: these reference rates are built in, and the
 * USD→CNY rate is the usdCnyRate setting so Chinese readers can adjust it.
 */
export type CostCurrency = 'USD' | 'CNY'

/** CNY per USD; mirrors the default of the usdCnyRate setting. */
export const DEFAULT_USD_CNY_RATE = 7.2

/** Approximate USD per unit for the currencies that commonly appear in billing notes. */
const USD_PER_UNIT: Record<string, number> = {
  eur: 1.08,
  '€': 1.08,
  gbp: 1.27,
  '£': 1.27,
  jpy: 0.0067,
  円: 0.0067,
  hkd: 0.128,
  'hk$': 0.128,
  twd: 0.031,
  'nt$': 0.031,
  krw: 0.00073,
  '₩': 0.00073,
  sgd: 0.74,
  's$': 0.74,
  aud: 0.65,
  'a$': 0.65,
  cad: 0.73,
  'c$': 0.73,
  chf: 1.13,
  rub: 0.011,
  '₽': 0.011,
  inr: 0.012,
  '₹': 0.012,
}

const USD_CODES = new Set(['$', 'us$', 'usd', '美元'])
const CNY_CODES = new Set(['¥', '￥', 'cny', 'rmb', 'cnh', '元', '人民币', '人民幣'])

const normalise = (currency: string) => currency.trim().toLowerCase().replace(/\s+/g, '')

/** One unit of `currency` in USD. Unknown currency codes are counted 1:1. */
export function toUsd(amount: number, currency: string, usdCnyRate = DEFAULT_USD_CNY_RATE): number {
  const code = normalise(currency)
  if (USD_CODES.has(code)) return amount
  const rate = usdCnyRate > 0 ? usdCnyRate : DEFAULT_USD_CNY_RATE
  if (CNY_CODES.has(code)) return amount / rate
  return amount * (USD_PER_UNIT[code] ?? 1)
}

/** Chinese reads the total in CNY; every other locale reads it in USD. */
export function costCurrency(language: string): CostCurrency {
  return language.toLowerCase().startsWith('zh') ? 'CNY' : 'USD'
}

/** Sum monthly costs across currencies in the reader's currency. */
export function totalMonthlyCost(
  costs: readonly { amount: number; currency: string }[],
  target: CostCurrency,
  usdCnyRate = DEFAULT_USD_CNY_RATE,
): number {
  const rate = usdCnyRate > 0 ? usdCnyRate : DEFAULT_USD_CNY_RATE
  const usd = costs.reduce((sum, c) => sum + toUsd(c.amount, c.currency, rate), 0)
  return target === 'CNY' ? usd * rate : usd
}
