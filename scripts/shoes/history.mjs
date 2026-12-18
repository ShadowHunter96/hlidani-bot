// The lowest price of every day at which a watched shoe could be bought in the wanted size.
import { AVAILABLE } from './alert.mjs'

const MAX_DAYS = 400

/** Adds today's lowest available price (CZK) to a shoe's history; one entry per day, the lower wins. */
export function addToHistory(history = [], offers, today) {
  const available = offers.filter((offer) => !offer.stale && AVAILABLE.has(offer.availability) && offer.priceCzk != null)
  if (available.length === 0) return history.slice(-MAX_DAYS)
  const best = available.reduce((low, offer) => (offer.priceCzk < low.priceCzk ? offer : low))
  const entry = { date: today, price: best.priceCzk, store: best.store }
  const kept = history.filter((item) => item.date !== today)
  const same = history.find((item) => item.date === today)
  kept.push(same && same.price <= entry.price ? same : entry)
  return kept.sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_DAYS)
}
