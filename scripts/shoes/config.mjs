// Which shoes are watched, in which size, and where. Change this file to watch other shoes.
//
// codes: the manufacturer's product codes of the colourway (the same in every store).
// sizes: labels of the size in the stores; adidas sells EU 43 as "43 1/3".
// footshop: Footshop category pages (paths after /cs/) that list the colourway.
// aboutyou: About You has no search address, so the shoe's page or the brand's sneakers.
// A separate e-mail (GitHub issue) comes when a shoe can be bought in the size below this price.
export const PRICE_LIMIT_CZK = 2000

export const SHOES = [
  {
    id: 'adidas-superstar',
    name: 'adidas Superstar',
    detail: 'pánské, bílé s černými pruhy',
    // Superstar II Ftwr White/Core Black/Ftwr White first; the other codes are the same colourway elsewhere.
    codes: ['IH8659', 'JI0124', 'EG4958'],
    sizes: ['43', '43 1/3'],
    footshop: ['356-adidas-superstar'],
    aboutyou: 'https://www.aboutyou.cz/c/muzi/boty/tenisky-20215?brand=adidas-originals-290',
  },
  {
    id: 'nike-air-max-90-leather',
    name: "Nike Air Max 90 Leather",
    detail: 'pánské, černé',
    codes: ['CZ5594-001'],
    sizes: ['43'],
    footshop: ['202-nike-air-max-90-leather', '64-nike-air-max-90'],
    aboutyou: 'https://www.aboutyou.cz/c/muzi/boty/tenisky-20215?brand=nike-sportswear-53709',
  },
  {
    id: 'nike-air-force-1-black',
    name: "Nike Air Force 1 '07",
    detail: 'pánské, celočerné',
    codes: ['CW2288-001'],
    sizes: ['43'],
    footshop: ['63-nike-air-force-1'],
    aboutyou: 'https://www.aboutyou.cz/p/nike-sportswear/tenisky-air-force-1-07-28614160',
  },
]

/**
 * Stores whose pages refuse automated requests (adidas.cz and Zalando say so outright, About You
 * sends its products only to a full browser). They are not scraped; the page links to a search
 * in each of them so the shoe can be checked by hand.
 */
export const MANUAL_STORES = [
  { id: 'adidas', name: 'adidas.cz', link: (shoe) => `https://www.adidas.cz/search?q=${encodeURIComponent(shoe.codes[0])}` },
  { id: 'zalando', name: 'Zalando', link: (shoe) => `https://www.zalando.cz/katalog/?q=${encodeURIComponent(shoe.codes[0])}` },
  { id: 'aboutyou', name: 'About You', link: (shoe) => shoe.aboutyou ?? 'https://www.aboutyou.cz/c/muzi/boty/tenisky-20215' },
]
