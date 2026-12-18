import './site-nav.css'

// The other pages live in the eurojackpot-prehled repository; the shoes have their own.
const OTHER_SITE = 'https://shadowhunter96.github.io/eurojackpot-prehled/'
const PAGES = [
  { path: '', title: 'Eurojackpot přehled', description: 'Výsledky losování a statistiky čísel' },
  { path: 'supermarkety-slevy/', title: 'Slevy v supermarketech', description: 'Nejlevnější akce v Lidlu, Kauflandu a dalších' },
  { path: 'letenky/', title: 'Letenky z Prahy', description: 'Nejlevnější jednosměrné lety do 300 Kč' },
]

/** Links to the other pages, shown in the footer like on those pages. */
export function SiteLinks() {
  return (
    <nav className="site-nav" aria-label="Další stránky">
      <span className="site-nav-label">Další stránky</span>
      <ul>
        <li>
          <span className="site-nav-link is-current" aria-current="page">
            <strong>Hlídání bot</strong>
            <span>Cena a sklad tenisek ve velikosti 43</span>
          </span>
        </li>
        {PAGES.map((page) => (
          <li key={page.path}>
            <a className="site-nav-link" href={`${OTHER_SITE}${page.path}`}>
              <strong>{page.title} <span aria-hidden="true">→</span></strong>
              <span>{page.description}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** The restaurant banner, the same as on the salary calculator. */
export function RestaurantPromo() {
  return (
    <a className="promo" href="https://hualongzhai.cz/" target="_blank" rel="noopener">
      <span className="promo-ad">Tip</span>
      <span className="promo-logo" aria-hidden="true">🐉</span>
      <b>Restaurace Hua Long Zhai</b>
      <span className="promo-text">Domácí pokrmy podle rodinných receptů a polední bufet. Vladislavova 50/11, Praha 1 – Nové Město.</span>
      <span className="promo-cta">Prohlédnout menu →</span>
    </a>
  )
}
