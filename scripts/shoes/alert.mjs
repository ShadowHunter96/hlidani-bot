// Which watched shoes became available in the wanted size, or cheaper, since the last run.

export const SITE_URL = 'https://shadowhunter96.github.io/hlidani-bot/'

export const AVAILABLE = new Set(['in_stock', 'last', 'supplier'])
const AVAILABILITY_LABELS = { in_stock: 'skladem', last: 'poslední kusy', supplier: 'na objednávku od dodavatele' }

const isAvailable = (offer) => Boolean(offer && AVAILABLE.has(offer.availability))

/**
 * Changes worth a notification: the size is available where it was not (`kind: 'available'`), or
 * an available size got cheaper in the store's own currency (`kind: 'cheaper'`), so that the daily
 * euro rate does not look like a discount.
 */
export function shoeChanges(before, after) {
  const changes = []
  for (const shoe of after.shoes ?? []) {
    const old = before?.shoes?.find((item) => item.id === shoe.id)
    for (const offer of shoe.offers) {
      if (!isAvailable(offer) || offer.stale) continue
      const previous = old?.offers.find((item) => item.store === offer.store)
      if (!isAvailable(previous)) changes.push({ kind: 'available', shoe, offer })
      else if (offer.price != null && previous.price != null && offer.price < previous.price) {
        changes.push({ kind: 'cheaper', shoe, offer, previousPrice: previous.price })
      }
    }
  }
  return changes
}

const underLimit = (offer, limit) => isAvailable(offer) && !offer.stale && offer.priceCzk != null && offer.priceCzk < limit

/**
 * Offers that can be bought in the size for less than `limit` crowns and could not be before
 * (sold out, dearer, or not offered). Each offer is announced once, until it goes over the limit again.
 */
export function offersUnderLimit(before, after, limit) {
  const found = []
  for (const shoe of after.shoes ?? []) {
    const old = before?.shoes?.find((item) => item.id === shoe.id)
    for (const offer of shoe.offers) {
      if (!underLimit(offer, limit)) continue
      const previous = old?.offers.find((item) => item.store === offer.store)
      if (!(previous && isAvailable(previous) && previous.priceCzk != null && previous.priceCzk < limit)) found.push({ shoe, offer })
    }
  }
  return found.sort((a, b) => a.offer.priceCzk - b.offer.priceCzk)
}

export function limitMessage(found, data, limit) {
  const storeName = (id) => data.stores?.find((store) => store.id === id)?.name ?? id
  const lines = found.map(({ shoe, offer }) => {
    const original = offer.currency === 'CZK' ? '' : ` (${money(offer.price, offer.currency)})`
    return `- ${shoe.name} (${shoe.detail}), velikost ${offer.size}: ${money(offer.priceCzk, 'CZK')}${original} · ${storeName(offer.store)}\n  ${offer.url}`
  })
  const cheapest = found[0]
  return {
    subject: `Boty pod ${money(limit, 'CZK')}: ${cheapest.shoe.name} za ${money(cheapest.offer.priceCzk, 'CZK')}${found.length > 1 ? ` a ${found.length - 1} další` : ''}`,
    body: `Hlídané boty jdou ve velikosti 43 koupit levněji než za ${money(limit, 'CZK')}:\n\n${lines.join('\n')}\n\n`
      + 'Sklad se může během dne vyprodat, rozhoduje stav v obchodě.\n'
      + `Přehled všech bot: ${SITE_URL}\n`,
  }
}

const money = (value, currency) => currency === 'CZK'
  ? `${Math.round(value).toLocaleString('cs-CZ')} Kč`
  : `${value.toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency === 'EUR' ? '€' : currency}`

export function alertMessage(changes, data) {
  const storeName = (id) => data.stores?.find((store) => store.id === id)?.name ?? id
  const lines = changes.map(({ kind, shoe, offer, previousPrice }) => {
    const price = offer.price == null ? 'cena neuvedena' : money(offer.price, offer.currency)
    const what = kind === 'cheaper'
      ? `zlevnilo z ${money(previousPrice, offer.currency)} na ${price}`
      : `${AVAILABILITY_LABELS[offer.availability]} za ${price}`
    return `- ${shoe.name} (${shoe.detail}), velikost ${offer.size}: ${what} · ${storeName(offer.store)}\n  ${offer.url}`
  })
  const available = changes.filter((change) => change.kind === 'available').length
  const cheaper = changes.length - available
  const parts = [available && `${available}× skladem`, cheaper && `${cheaper}× zlevnění`].filter(Boolean)
  return {
    subject: `Boty: ${parts.join(', ')}`,
    body: `Změny u hlídaných bot:\n\n${lines.join('\n')}\n\n`
      + 'Sklad se může během dne vyprodat, rozhoduje stav v obchodě.\n'
      + `Přehled všech bot: ${SITE_URL}\n`,
  }
}
