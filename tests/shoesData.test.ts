import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bestOffer, discountPercent, formatInStores, formatOriginal, historyStats, sortOffers } from '../src/shoesData.ts'
import type { Availability, Offer, Shoe } from '../src/types.ts'

function offer(store: Offer['store'], availability: Availability, priceCzk: number | null): Offer {
  return {
    store, code: 'CW2288-001', name: '', url: '', price: priceCzk, regularPrice: null, currency: 'CZK', priceCzk,
    regularPriceCzk: null, size: '43', availability, checkedAt: '2026-12-18T06:30:00Z',
  }
}

const shoe = (offers: Offer[]): Shoe => ({ id: 'x', name: 'x', detail: '', codes: ['CW2288-001'], sizes: ['43'], offers, manual: [], history: [] })

test('available offers come first from the cheapest, and the best one is available', () => {
  const offers = [offer('nike', 'sold_out', 1999), offer('footshop', 'in_stock', 2699), offer('adsport', 'supplier', 2599)]
  assert.deepEqual(sortOffers(offers).map((item) => item.store), ['adsport', 'footshop', 'nike'])
  assert.equal(bestOffer(shoe(offers))?.store, 'adsport')
  assert.equal(bestOffer(shoe([offer('nike', 'missing', 1999)])), null)
})

test('discount, prices and counts in Czech', () => {
  assert.equal(discountPercent({ ...offer('footshop', 'in_stock', 2699), regularPrice: 2999 }), 10)
  assert.equal(discountPercent(offer('footshop', 'in_stock', 2699)), 0)
  assert.equal(formatOriginal(149.99, 'EUR').replace(/\s/g, ' '), '149,99 €')
  assert.equal(formatOriginal(2699, 'CZK').replace(/\s/g, ' '), '2 699 Kč')
  assert.deepEqual([1, 3, 5].map(formatInStores), ['v 1 obchodě', 've 3 obchodech', 'v 5 obchodech'])
  assert.deepEqual(historyStats([{ date: '2026-12-17', price: 2799, store: 'footshop' }, { date: '2026-12-18', price: 2699, store: 'adsport' }]),
    { lowest: 2699, highest: 2799, days: 2, since: '2026-12-17' })
})
