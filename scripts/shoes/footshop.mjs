// Footshop (footshop.cz): product pages refuse automated requests, but category pages carry the
// product list as JSON with the price and the sizes that can be ordered. The search page does not
// exist for scripts, so each shoe names the categories that list it (see config.mjs).
import { getHtml } from './http.mjs'
import { sizeMatches } from './sizes.mjs'

const BASE = 'https://www.footshop.cz/cs'
// A category of popular models has about a dozen pages of 24 products.
const MAX_PAGES = 15

export const categoryUrl = (category, page = 1) => `${BASE}/${category}${page > 1 ? `?page=${page}` : ''}`

/** Reads the JSON object that starts at `start`, honouring strings and nesting. */
function jsonObjectAt(text, start) {
  let depth = 0
  let inString = false
  for (let index = start; index < text.length; index++) {
    const char = text[index]
    if (inString) {
      if (char === '\\') index++
      else if (char === '"') inString = false
    } else if (char === '"') inString = true
    else if (char === '{') depth++
    else if (char === '}' && --depth === 0) return JSON.parse(text.slice(start, index + 1))
  }
  throw new Error('Nedokončený JSON produktu Footshopu.')
}

/** Products of one category page: code, name, link, price, sizes on offer; and the page count. */
export function parseFootshopCategory(html) {
  const products = []
  const seen = new Set()
  for (const match of html.matchAll(/\{"id":\d+,"code":"/g)) {
    const item = jsonObjectAt(html, match.index)
    if (seen.has(item.id) || !item.price) continue
    seen.add(item.id)
    products.push({
      code: item.code,
      name: item.name,
      url: `${BASE}/${item.url}`,
      price: item.price.czk ?? item.price.value,
      regularPrice: item.price.sale?.active ? item.price.czk_without_reduction ?? item.price.value_without_reduction : null,
      inStock: item.in_stock !== false && item.sold_out !== true,
      sizes: (item.attributes?.variants ?? []).map((variant) => ({ label: variant.name, url: `${BASE}/${variant.url}` })),
    })
  }
  const pages = Number(html.match(/"pagination":\{[^}]*"total_pages":(\d+)/)?.[1] ?? 1)
  return { products, pages }
}

export async function scrapeFootshop(shoe) {
  const codes = new Set(shoe.codes)
  for (const category of shoe.footshop ?? []) {
    let pages = 1
    for (let page = 1; page <= Math.min(pages, MAX_PAGES); page++) {
      const html = await getHtml(categoryUrl(category, page))
      if (!html) break
      const result = parseFootshopCategory(html)
      pages = result.pages
      // Codes are tried in the order of the configuration, so the first colourway wins.
      const product = shoe.codes.map((code) => result.products.find((item) => item.code === code)).find(Boolean)
      if (!product || !codes.has(product.code)) continue
      const size = product.sizes.find((item) => sizeMatches(item.label, shoe.sizes))
      return {
        code: product.code,
        name: product.name,
        url: size?.url ?? product.url,
        price: product.price,
        regularPrice: product.regularPrice,
        currency: 'CZK',
        size: size?.label ?? null,
        // The list shows only the sizes that can be ordered.
        availability: product.inStock && size ? 'in_stock' : 'sold_out',
      }
    }
  }
  return null
}
