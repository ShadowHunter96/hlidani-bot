import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseAdsportProduct, parseAdsportSearch } from '../scripts/shoes/adsport.mjs'
import { alertMessage, limitMessage, offersUnderLimit, shoeChanges } from '../scripts/shoes/alert.mjs'
import { parseCnbRate } from '../scripts/shoes/currency.mjs'
import { parseFootshopCategory } from '../scripts/shoes/footshop.mjs'
import { addToHistory } from '../scripts/shoes/history.mjs'
import { parseNikeAvailability, parseNikeProduct } from '../scripts/shoes/nike.mjs'
import { normalizeSize, sizeMatches } from '../scripts/shoes/sizes.mjs'

test('sizes match however the store writes them', () => {
  assert.equal(normalizeSize('EUR 43,5'), '43.5')
  assert.equal(normalizeSize('43⅓'), '43 1/3')
  assert.equal(sizeMatches('EUR 43', ['43']), true)
  assert.equal(sizeMatches('43 1/3', ['43', '43 1/3']), true)
  assert.equal(sizeMatches('43.5', ['43']), false)
  assert.equal(sizeMatches('EU 42 2/3', ['43', '43 1/3']), false)
})

test('Nike product page gives the price and the GTIN of every size; the API says which ship', () => {
  const nextData = {
    props: {
      pageProps: {
        selectedProduct: {
          styleColor: 'CW2288-001',
          productInfo: { fullTitle: "Pánské boty Nike Air Force 1 '07" },
          pdpUrl: { url: 'https://www.nike.com/cz/t/x/CW2288-001' },
          prices: { currency: 'EUR', currentPrice: 99.99, initialPrice: 119.99 },
          sizes: [
            { localizedLabel: '42.5', gtins: [{ gtin: '1' }] },
            { localizedLabel: '43', gtins: [{ gtin: '2' }] },
          ],
        },
      },
    },
  }
  const html = `<html><script id="__NEXT_DATA__" type="application/json">${JSON.stringify(nextData)}</script></html>`
  const product = parseNikeProduct(html, 'CW2288-001')
  assert.equal(product.price, 99.99)
  assert.equal(product.regularPrice, 119.99)
  assert.deepEqual(product.sizes[1], { label: '43', gtins: ['2'] })
  assert.equal(parseNikeProduct(html, 'CZ5594-001'), null)

  const levels = parseNikeAvailability({ objects: [{ gtin: '1', available: false, level: 'OOS' }, { gtin: '2', available: true, level: 'LOW' }] })
  assert.equal(levels.get('2'), 'LOW')
  assert.equal(levels.get('1'), 'OOS')
})

test('AD Sport search finds the product by its code and the page tells stock per size', () => {
  const search = '<a href="https://www.adsport.cz/panske-tenisky-nike-air-force-1-07-le-cw2288-001/">x</a>'
    + '<a href="https://www.adsport.cz/damske-tenisky-nike-dd8959-001/">y</a>'
  assert.deepEqual(parseAdsportSearch(search, 'CW2288-001'), ['https://www.adsport.cz/panske-tenisky-nike-air-force-1-07-le-cw2288-001/'])

  const variant = (eur, delivery, extra = '') => `<a href="#1" data-html="true" class="html-tooltip variant" data-id="1"><span class="name" >US</span>`
    + `<span class="name-eur" >EUR ${eur}</span><div class="variant-delivery hide" ><span class="delivery-text" >${delivery}</span>${extra}</div></a>`
  const page = `<meta property="og:title" content="Pánské tenisky Nike AIR FORCE 1 &#039;07 LE černé | AD Sport" />`
    + '<meta itemprop="price" content="2699" />'
    + variant('42,5', '7 - 9 prac.&nbsp;dní')
    + variant('43', 'skladem', '<strong class="stock-last-item" >Poslední kus!</strong>')
  const product = parseAdsportProduct(page)
  assert.equal(product.name, "Pánské tenisky Nike AIR FORCE 1 '07 LE černé")
  assert.equal(product.price, 2699)
  assert.deepEqual(product.sizes, [
    { label: 'EUR 42,5', delivery: '7 - 9 prac. dní', inStock: false, last: false },
    { label: 'EUR 43', delivery: 'skladem', inStock: true, last: true },
  ])
})

test('Footshop category JSON gives the price, the sale and the sizes on offer', () => {
  const item = {
    id: 98497,
    code: 'CW2288-001',
    name: "Nike Air Force 1 '07 Black/ Black",
    description: '<p>{"nested": "braces" in text}</p>',
    url: 'panske-tenisky-a-boty/98497-nike.html',
    price: { value: 2699, czk: 2699, czk_without_reduction: 2999, sale: { active: true } },
    attributes: { variants: [{ name: '43', url: 'panske-tenisky-a-boty/98497-nike.html?size=30' }] },
    sold_out: false,
    in_stock: true,
  }
  const html = `<script>window.x = {"products":[${JSON.stringify(item)}],"pagination":{"page":1,"total_pages":5,"items_per_page":24}}</script>`
  const { products, pages } = parseFootshopCategory(html)
  assert.equal(pages, 5)
  assert.deepEqual(products, [{
    code: 'CW2288-001',
    name: "Nike Air Force 1 '07 Black/ Black",
    url: 'https://www.footshop.cz/cs/panske-tenisky-a-boty/98497-nike.html',
    price: 2699,
    regularPrice: 2999,
    inStock: true,
    sizes: [{ label: '43', url: 'https://www.footshop.cz/cs/panske-tenisky-a-boty/98497-nike.html?size=30' }],
  }])
})

test('ČNB rate list gives crowns per euro', () => {
  const text = '18.12.2026 #245\nzemě|měna|množství|kód|kurz\nEMU|euro|1|EUR|24,500\nJaponsko|jen|100|JPY|15,100\n'
  assert.equal(parseCnbRate(text, 'EUR'), 24.5)
  assert.equal(parseCnbRate(text, 'JPY'), 0.151)
})

const offer = (store, availability, price, extra = {}) => ({
  store, availability, price, currency: 'CZK', priceCzk: price, size: '43', url: `https://${store}.example/`, ...extra,
})
const data = (offers) => ({
  stores: [{ id: 'footshop', name: 'Footshop' }, { id: 'nike', name: 'Nike.com' }],
  shoes: [{ id: 'af1', name: "Nike Air Force 1 '07", detail: 'černé', offers }],
})

test('a notification comes when the size is newly available or cheaper, not for the same state', () => {
  const before = data([offer('footshop', 'sold_out', 2699), offer('nike', 'in_stock', 119.99, { currency: 'EUR' })])
  const after = data([offer('footshop', 'in_stock', 2699), offer('nike', 'in_stock', 99.99, { currency: 'EUR' })])
  const changes = shoeChanges(before, after)
  assert.deepEqual(changes.map((change) => [change.kind, change.offer.store]), [['available', 'footshop'], ['cheaper', 'nike']])
  const message = alertMessage(changes, after)
  assert.equal(message.subject, 'Boty: 1× skladem, 1× zlevnění')
  assert.match(message.body, /velikost 43: skladem za 2\s699 Kč · Footshop/)
  assert.match(message.body, /zlevnilo z 119,99 € na 99,99 €/)

  assert.deepEqual(shoeChanges(after, after), [])
  // An offer kept from an earlier run is not news.
  assert.deepEqual(shoeChanges(before, data([offer('footshop', 'in_stock', 2699, { stale: true })])), [])
  // The first run announces everything that is available.
  assert.equal(shoeChanges(null, after).length, 2)
})

test('history keeps the lowest available price of each day', () => {
  let history = addToHistory([], [offer('nike', 'in_stock', 2940), offer('footshop', 'in_stock', 2699)], '2026-12-18')
  assert.deepEqual(history, [{ date: '2026-12-18', price: 2699, store: 'footshop' }])
  history = addToHistory(history, [offer('footshop', 'in_stock', 2799)], '2026-12-18')
  assert.deepEqual(history, [{ date: '2026-12-18', price: 2699, store: 'footshop' }])
  history = addToHistory(history, [offer('footshop', 'sold_out', 1999)], '2026-12-19')
  assert.equal(history.length, 1)
  history = addToHistory(history, [offer('footshop', 'supplier', 2500)], '2026-12-19')
  assert.deepEqual(history.at(-1), { date: '2026-12-19', price: 2500, store: 'footshop' })
})

test('a shoe under the price limit is announced once, when it first gets there', () => {
  const before = data([offer('footshop', 'in_stock', 2099), offer('nike', 'sold_out', 1900)])
  const after = data([
    offer('footshop', 'in_stock', 1999),
    offer('nike', 'in_stock', 79.99, { currency: 'EUR', priceCzk: 1960 }),
  ])
  const found = offersUnderLimit(before, after, 2000)
  assert.deepEqual(found.map(({ offer: item }) => item.store), ['nike', 'footshop'])
  const message = limitMessage(found, after, 2000)
  assert.equal(message.subject.replace(/\s/g, ' '), "Boty pod 2 000 Kč: Nike Air Force 1 '07 za 1 960 Kč a 1 další")
  assert.match(message.body, /1\s960 Kč \(79,99 €\) · Nike\.com/)

  // Still under the limit on the next run: no new message.
  assert.deepEqual(offersUnderLimit(after, after, 2000), [])
  // Exactly the limit is not under it, and neither is a size that cannot be bought or a stale offer.
  assert.deepEqual(offersUnderLimit(null, data([
    offer('footshop', 'in_stock', 2000),
    offer('nike', 'sold_out', 1500),
    offer('adsport', 'in_stock', 1500, { stale: true }),
  ]), 2000), [])
})
