// AD Sport (adsport.cz): the shop's search finds the product by its code, and the product page
// lists every size with its delivery time: "skladem" is in the shop's own stock, a delivery time
// in days means the size is ordered from the supplier.
import { decodeEntities, getHtml } from './http.mjs'
import { sizeMatches } from './sizes.mjs'

const BASE = 'https://www.adsport.cz'

export const searchUrl = (code) => `${BASE}/vyhledat/?kw=${encodeURIComponent(code)}`

/** Product page links in search results whose address ends with the product code. */
export function parseAdsportSearch(html, code) {
  const suffix = `-${code.toLowerCase()}/`
  const links = [...html.matchAll(/href="(https:\/\/www\.adsport\.cz\/[^"#?]+\/)"/g)].map((match) => match[1])
  return [...new Set(links.filter((link) => link.toLowerCase().endsWith(suffix)))]
}

/** Name, price and sizes with delivery from a product page. */
export function parseAdsportProduct(html) {
  const title = html.match(/<meta property="og:title" content="([^"]+)"/)?.[1]
  const price = Number(html.match(/itemprop="price" content="([\d.]+)"/)?.[1])
  const sizes = [...html.matchAll(/<a [^>]*class="html-tooltip variant"[^>]*>([\s\S]*?)<\/a>/g)].map(([, variant]) => {
    const label = variant.match(/<span class="name-eur" >([^<]+)<\/span>/)?.[1] ?? ''
    const delivery = decodeEntities(variant.match(/<span class="delivery-text" >([^<]+)<\/span>/)?.[1] ?? '').trim()
    const last = /class="stock-last-items?"/.test(variant)
    return { label: decodeEntities(label).trim(), delivery, inStock: delivery.toLowerCase() === 'skladem', last }
  })
  return {
    name: title ? decodeEntities(title).replace(/\s*\|\s*AD Sport\s*$/, '') : null,
    price: Number.isFinite(price) && price > 0 ? price : null,
    sizes,
  }
}

export async function scrapeAdsport(shoe) {
  for (const code of shoe.codes) {
    const results = await getHtml(searchUrl(code))
    const [url] = results ? parseAdsportSearch(results, code) : []
    if (!url) continue
    const html = await getHtml(url)
    if (!html) continue
    const product = parseAdsportProduct(html)
    const size = product.sizes.find((item) => sizeMatches(item.label, shoe.sizes))
    return {
      code,
      name: product.name ?? code,
      url,
      price: product.price,
      regularPrice: null,
      currency: 'CZK',
      size: size?.label.replace(/^EUR\s*/i, '') ?? null,
      availability: !size ? 'missing' : size.inStock ? (size.last ? 'last' : 'in_stock') : size.delivery ? 'supplier' : 'sold_out',
      delivery: size?.delivery || null,
    }
  }
  return null
}
