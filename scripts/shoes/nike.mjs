// Nike.com/cz: the product page lists every size with its GTIN and the price (in euros), and the
// same availability endpoint the page calls says which GTINs can be shipped.
import { getHtml, getJson } from './http.mjs'
import { sizeMatches } from './sizes.mjs'

const AVAILABILITY_API = 'https://api.nike.com/deliver/available_gtins/v3'
// Nike's merchandise group for the European stores, nike.com/cz included.
const MERCH_GROUP = 'XP'

/** Product page of a colourway; Nike redirects it to the page with the product's name. */
export const productUrl = (code) => `https://www.nike.com/cz/t/-/${code}`

/** Name, price and sizes (EU label → GTIN) from the page's __NEXT_DATA__, or null without the product. */
export function parseNikeProduct(html, code) {
  const json = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s)?.[1]
  if (!json) throw new Error('Stránka Nike neobsahuje data produktu.')
  const product = JSON.parse(json).props?.pageProps?.selectedProduct
  if (!product || product.styleColor !== code) return null
  return {
    name: product.productInfo?.fullTitle ?? product.productInfo?.title ?? code,
    url: product.pdpUrl?.url ?? productUrl(code),
    price: product.prices?.currentPrice ?? null,
    regularPrice: product.prices?.initialPrice ?? null,
    currency: product.prices?.currency ?? 'EUR',
    sizes: (product.sizes ?? []).map((size) => ({
      label: size.localizedLabel,
      gtins: (size.gtins ?? []).map((item) => item.gtin),
    })),
  }
}

/** GTIN → availability level (HIGH, MEDIUM, LOW, OOS) from the available_gtins answer. */
export function parseNikeAvailability(answer) {
  return new Map((answer?.objects ?? []).map((item) => [item.gtin, item.available ? item.level : 'OOS']))
}

export async function scrapeNike(shoe) {
  for (const code of shoe.codes) {
    const html = await getHtml(productUrl(code))
    const product = html && parseNikeProduct(html, code)
    if (!product) continue
    const wanted = product.sizes.filter((size) => sizeMatches(size.label, shoe.sizes))
    const levels = parseNikeAvailability(await getJson(`${AVAILABILITY_API}?filter=styleColor(${code})&filter=merchGroup(${MERCH_GROUP})`))
    const level = wanted.flatMap((size) => size.gtins).map((gtin) => levels.get(gtin)).find((item) => item && item !== 'OOS')
    return {
      code,
      name: product.name,
      url: product.url,
      price: product.price,
      regularPrice: product.regularPrice,
      currency: product.currency,
      size: wanted[0]?.label ?? null,
      // Without the size on the page the shoe is not made in it; without a level Nike did not say.
      availability: wanted.length === 0 ? 'missing' : level ? (level === 'LOW' ? 'last' : 'in_stock') : 'sold_out',
    }
  }
  return null
}
