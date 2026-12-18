import type { Availability, HistoryEntry, Offer, Shoe } from './types'

export const STORE_NAMES: Record<string, string> = { nike: 'Nike.com', footshop: 'Footshop', adsport: 'AD Sport' }

const AVAILABLE: Availability[] = ['in_stock', 'last', 'supplier']

export const AVAILABILITY_LABELS: Record<Availability, string> = {
  in_stock: 'Skladem',
  last: 'Poslední kusy',
  supplier: 'Na objednávku',
  sold_out: 'Vyprodáno',
  missing: 'Velikost nevedou',
}

export function isAvailable(offer: Offer) {
  return AVAILABLE.includes(offer.availability)
}

/** Available offers first, each group from the cheapest; offers without a price go last. */
export function sortOffers(offers: Offer[]) {
  const rank = (offer: Offer) => (isAvailable(offer) ? 0 : 1)
  return [...offers].sort((a, b) => rank(a) - rank(b) || (a.priceCzk ?? Infinity) - (b.priceCzk ?? Infinity))
}

/** The cheapest offer that can be bought in the wanted size, or null. */
export function bestOffer(shoe: Shoe) {
  return sortOffers(shoe.offers).find((offer) => isAvailable(offer) && offer.priceCzk != null) ?? null
}

/** Lowest and highest price in the history and since when it is kept. */
export function historyStats(history: HistoryEntry[]) {
  if (history.length === 0) return null
  const prices = history.map((entry) => entry.price)
  return { lowest: Math.min(...prices), highest: Math.max(...prices), days: history.length, since: history[0].date }
}

export function discountPercent(offer: Offer) {
  if (offer.price == null || offer.regularPrice == null || offer.regularPrice <= offer.price) return 0
  return Math.round((1 - offer.price / offer.regularPrice) * 100)
}

export function formatCzk(price: number) {
  return `${Math.round(price).toLocaleString('cs-CZ')} Kč`
}

/** "149,99 €" for euro prices, "2 699 Kč" for crowns. */
export function formatOriginal(price: number, currency: string) {
  if (currency === 'CZK') return formatCzk(price)
  return `${price.toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency === 'EUR' ? '€' : currency}`
}

export function formatDay(iso: string) {
  return new Date(iso).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Prague' })
}

export function formatDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** "v 1 obchodě", "ve 3 obchodech", "v 5 obchodech" */
export function formatInStores(count: number) {
  if (count === 1) return 'v 1 obchodě'
  return `${count >= 2 && count <= 4 ? 've' : 'v'} ${count} obchodech`
}
