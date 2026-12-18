// Checks the price and the stock of the watched shoes in the wanted size (scripts/shoes/config.mjs)
// and saves them into public/data/shoes.json. Run with `npm run update-shoes`.
// A store that cannot be read keeps the offers saved last time and the run ends with an error.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { scrapeAdsport, searchUrl as adsportSearch } from './shoes/adsport.mjs'
import { MANUAL_STORES, SHOES } from './shoes/config.mjs'
import { eurRate } from './shoes/currency.mjs'
import { scrapeFootshop } from './shoes/footshop.mjs'
import { addToHistory } from './shoes/history.mjs'
import { scrapeNike } from './shoes/nike.mjs'

const DATA_FILE = resolve(dirname(fileURLToPath(import.meta.url)), '../public/data/shoes.json')
const STORES = [
  { id: 'nike', name: 'Nike.com', scrape: scrapeNike, applies: (shoe) => shoe.codes.some((code) => /^[A-Z]{2}\d{4}-\d{3}$/.test(code)) },
  { id: 'footshop', name: 'Footshop', scrape: scrapeFootshop, applies: (shoe) => (shoe.footshop ?? []).length > 0 },
  { id: 'adsport', name: 'AD Sport', scrape: scrapeAdsport, applies: () => true },
]

async function readPrevious() {
  try {
    return JSON.parse(await readFile(DATA_FILE, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return { stores: [], shoes: [] }
    throw error
  }
}

const previous = await readPrevious()
const now = new Date()
const today = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' })
let rate = previous.eurRate ?? null
try {
  rate = await eurRate()
} catch (error) {
  console.warn(`::warning::Kurz eura se nepodařilo načíst (${error.message}), použije se ${rate ?? 'žádný'}.`)
}
const toCzk = (price, currency) => price == null ? null : currency === 'CZK' ? price : currency === 'EUR' && rate ? Math.round(price * rate) : null

const failures = new Map()
const shoes = []
for (const shoe of SHOES) {
  const old = previous.shoes?.find((item) => item.id === shoe.id)
  const offers = []
  for (const store of STORES) {
    if (!store.applies(shoe)) continue
    try {
      const offer = await store.scrape(shoe)
      if (offer) {
        offers.push({
          store: store.id,
          ...offer,
          priceCzk: toCzk(offer.price, offer.currency),
          regularPriceCzk: toCzk(offer.regularPrice, offer.currency),
          checkedAt: now.toISOString(),
        })
      }
      console.log(`${shoe.name} · ${store.name}: ${offer ? `${offer.availability}, ${offer.price} ${offer.currency}` : 'v nabídce není'}`)
    } catch (error) {
      failures.set(store.id, error.message)
      const kept = old?.offers.find((item) => item.store === store.id)
      if (kept) offers.push({ ...kept, stale: true })
      console.warn(`::warning::${shoe.name} · ${store.name}: nepodařilo se načíst (${error.message}).`)
    }
  }
  shoes.push({
    id: shoe.id,
    name: shoe.name,
    detail: shoe.detail,
    codes: shoe.codes,
    sizes: shoe.sizes,
    offers,
    manual: [
      ...MANUAL_STORES.map((store) => ({ store: store.id, name: store.name, url: store.link(shoe) })),
      // AD Sport is checked automatically; the search link helps when it does not carry the shoe.
      ...(offers.some((offer) => offer.store === 'adsport') ? [] : [{ store: 'adsport', name: 'AD Sport', url: adsportSearch(shoe.codes[0]) }]),
    ],
    history: addToHistory(old?.history, offers, today),
  })
}

if (failures.size === STORES.length) {
  console.error('::error::Nepodařilo se načíst žádný obchod, soubor zůstává beze změny.')
  process.exit(1)
}

const stores = STORES.map(({ id, name }) => {
  const last = previous.stores?.find((store) => store.id === id)
  return failures.has(id)
    ? { id, name, ok: false, fetchedAt: last?.fetchedAt ?? null, error: failures.get(id) }
    : { id, name, ok: true, fetchedAt: now.toISOString() }
})

await mkdir(dirname(DATA_FILE), { recursive: true })
await writeFile(DATA_FILE, `${JSON.stringify({
  generatedAt: now.toISOString(),
  eurRate: rate,
  stores,
  manualStores: MANUAL_STORES.map(({ id, name }) => ({ id, name })),
  shoes,
}, null, 2)}\n`)
console.log(`Uloženo ${shoes.length} bot do ${DATA_FILE}.`)
if (failures.size > 0) process.exitCode = 1
