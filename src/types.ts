export type StoreId = 'nike' | 'footshop' | 'adsport'

/**
 * in_stock: the size can be bought; last: the last pieces; supplier: the store orders it from its
 * supplier (AD Sport, several days); sold_out: the size is sold out; missing: the store does not
 * list the size at all.
 */
export type Availability = 'in_stock' | 'last' | 'supplier' | 'sold_out' | 'missing'

export type Offer = {
  store: StoreId
  code: string
  name: string
  url: string
  price: number | null
  regularPrice: number | null
  currency: string
  priceCzk: number | null
  regularPriceCzk: number | null
  size: string | null
  availability: Availability
  delivery?: string | null
  checkedAt: string
  /** Kept from an earlier run because the store could not be read now. */
  stale?: boolean
}

export type ManualLink = { store: string; name: string; url: string }

export type HistoryEntry = { date: string; price: number; store: StoreId }

export type Shoe = {
  id: string
  name: string
  detail: string
  codes: string[]
  sizes: string[]
  offers: Offer[]
  manual: ManualLink[]
  history: HistoryEntry[]
}

export type StoreStatus = { id: StoreId; name: string; ok: boolean; fetchedAt: string | null; error?: string }

export type ShoesData = {
  generatedAt: string
  eurRate: number | null
  stores: StoreStatus[]
  manualStores: { id: string; name: string }[]
  shoes: Shoe[]
}
