import {
  DEFAULT_COST_RATE_API_URL,
  FALLBACK_RATES,
  parseExchangeRates,
  type ExchangeRates,
} from './cost'

export const RATE_CACHE_KEY = 'celadon:exchange-rates:v1'
export const RATE_MAX_AGE_MS = 24 * 60 * 60 * 1000

export interface RateCache {
  at: number
  rates: ExchangeRates
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function readRateCache(): RateCache | null {
  const store = storage()
  if (!store) return null
  try {
    const raw = JSON.parse(store.getItem(RATE_CACHE_KEY) ?? '') as Partial<RateCache> | null
    if (raw && typeof raw.at === 'number' && raw.rates && typeof raw.rates === 'object') {
      return { at: raw.at, rates: raw.rates as ExchangeRates }
    }
  } catch {
    /* no cache */
  }
  return null
}

export function isRateCacheFresh(cache: RateCache, now = Date.now()) {
  return now - cache.at < RATE_MAX_AGE_MS
}

function saveRateCache(cache: RateCache) {
  try {
    storage()?.setItem(RATE_CACHE_KEY, JSON.stringify(cache))
  } catch {
    /* private mode */
  }
}

async function fetchExchangeRates(url: string): Promise<ExchangeRates> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 15_000)
  try {
    const res = await fetch(url, { headers: { accept: 'application/json' }, signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const rates = parseExchangeRates(await res.json())
    if (!rates) throw new Error('unexpected exchange-rate payload')
    return rates
  } finally {
    clearTimeout(timer)
  }
}

let pending: Promise<ExchangeRates> | null = null

/**
 * Rates for the monthly-cost total. A cached reply younger than 24 hours is used without a
 * request; otherwise the configured endpoint is fetched once and saved. On failure, the old
 * cache (or the built-in fallback) keeps the page working.
 */
export async function loadDailyRates(url = DEFAULT_COST_RATE_API_URL, now = Date.now()): Promise<ExchangeRates> {
  const cached = readRateCache()
  if (cached && isRateCacheFresh(cached, now)) return cached.rates
  if (pending) return pending
  if (!url.trim()) return cached?.rates ?? FALLBACK_RATES

  pending = (async () => {
    try {
      const rates = await fetchExchangeRates(url.trim())
      saveRateCache({ at: now, rates })
      return rates
    } catch {
      const rates = cached?.rates ?? FALLBACK_RATES
      // Remember the attempt too, so a failing endpoint is still tried only once a day.
      saveRateCache({ at: now, rates })
      return rates
    } finally {
      pending = null
    }
  })()
  return pending
}
