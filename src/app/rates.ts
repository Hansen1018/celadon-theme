import { useEffect, useState } from 'react'
import { FALLBACK_RATES, type ExchangeRates } from '@/core/cost'
import { loadDailyRates, readRateCache } from '@/core/rates'

/** Exchange rates for the monthly-cost total, refreshed at most once a day. */
export function useExchangeRates(url: string): ExchangeRates {
  const [rates, setRates] = useState<ExchangeRates>(() => readRateCache()?.rates ?? FALLBACK_RATES)

  useEffect(() => {
    let alive = true
    const load = () => {
      void loadDailyRates(url).then((next) => {
        if (alive) setRates(next)
      })
    }
    load()
    const timer = window.setInterval(load, 60 * 60 * 1000)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [url])

  return rates
}
