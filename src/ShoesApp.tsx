import { useEffect, useState } from 'react'
import './index.css'
import './base.css'
import './shoes.css'
import { RestaurantPromo, SiteLinks } from './SiteLinks'
import { applyTheme, currentTheme } from './theme'
import {
  AVAILABILITY_LABELS, STORE_NAMES, bestOffer, discountPercent, formatCzk, formatDate, formatDay, formatOriginal,
  formatInStores, historyStats, isAvailable, sortOffers,
} from './shoesData'
import type { Offer, Shoe, ShoesData } from './types'

function OfferRow({ offer, best }: { offer: Offer; best: boolean }) {
  const discount = discountPercent(offer)
  return (
    <li className={`shoe-offer ${best ? 'is-best' : ''} ${isAvailable(offer) ? '' : 'is-out'}`}>
      <div className="shoe-offer-store">
        <strong>{STORE_NAMES[offer.store] ?? offer.store}</strong>
        <span className={`shoe-stock shoe-stock-${offer.availability}`}>
          {AVAILABILITY_LABELS[offer.availability]}
          {offer.size && offer.availability !== 'missing' ? ` · vel. ${offer.size}` : ''}
          {offer.availability === 'supplier' && offer.delivery ? ` · ${offer.delivery}` : ''}
        </span>
        {offer.stale && <span className="shoe-stale">obchod se teď nepodařilo načíst, údaj z {formatDay(offer.checkedAt)}</span>}
      </div>
      <div className="shoe-offer-price">
        {offer.price != null ? (
          <>
            <strong>{offer.priceCzk != null ? formatCzk(offer.priceCzk) : formatOriginal(offer.price, offer.currency)}</strong>
            {offer.currency !== 'CZK' && <span>{formatOriginal(offer.price, offer.currency)}</span>}
            {discount > 0 && offer.regularPrice != null && (
              <span className="shoe-was">
                <s>{offer.regularPriceCzk != null ? formatCzk(offer.regularPriceCzk) : formatOriginal(offer.regularPrice, offer.currency)}</s> −{discount} %
              </span>
            )}
          </>
        ) : <span>cena neuvedena</span>}
      </div>
      <a className="deal-link" href={offer.url} target="_blank" rel="noreferrer">
        Do obchodu <span aria-hidden="true">↗</span>
      </a>
    </li>
  )
}

function ShoeCard({ shoe }: { shoe: Shoe }) {
  const best = bestOffer(shoe)
  const offers = sortOffers(shoe.offers)
  const stats = historyStats(shoe.history)
  const wanted = shoe.sizes[0]

  return (
    <article className={`shoe-card ${best ? 'is-available' : ''}`} id={shoe.id}>
      <header className="shoe-card-head">
        <div>
          <h2>{shoe.name}</h2>
          <p>{shoe.detail} · velikost <strong>{wanted}</strong> · kód {shoe.codes[0]}</p>
        </div>
        <div className={`shoe-verdict ${best ? 'is-yes' : 'is-no'}`}>
          {best ? (
            <>
              <span>Ve {wanted} skladem od</span>
              <strong>{formatCzk(best.priceCzk!)}</strong>
              <span>{STORE_NAMES[best.store]}</span>
            </>
          ) : (
            <>
              <span>Velikost {wanted}</span>
              <strong>není skladem</strong>
              <span>v hlídaných obchodech</span>
            </>
          )}
        </div>
      </header>

      {offers.length > 0 ? (
        <ul className="shoe-offers">
          {offers.map((offer) => <OfferRow key={offer.store} offer={offer} best={offer === best} />)}
        </ul>
      ) : (
        <div className="deals-empty">Žádný z automaticky hlídaných obchodů tuto botu teď nenabízí.</div>
      )}

      {stats && (
        <p className="shoe-history">
          Nejnižší cena ve velikosti {wanted} od {formatDate(stats.since)}: <strong>{formatCzk(stats.lowest)}</strong>
          {stats.highest > stats.lowest && <> · nejvyšší {formatCzk(stats.highest)}</>}
        </p>
      )}

      <div className="shoe-manual">
        <span>Zkontrolovat ručně:</span>
        {shoe.manual.map((link) => (
          <a key={link.store} href={link.url} target="_blank" rel="noreferrer">{link.name} <span aria-hidden="true">↗</span></a>
        ))}
      </div>
    </article>
  )
}

export function ShoesApp() {
  const [data, setData] = useState<ShoesData | null>(null)
  const [error, setError] = useState('')
  const [theme, setTheme] = useState(currentTheme)

  useEffect(() => {
    let cancelled = false
    fetch(new URL('./data/shoes.json', document.baseURI), { cache: 'no-cache' })
      .then((response) => {
        if (!response.ok) throw new Error(`Data o botách se nepodařilo načíst (${response.status}).`)
        return response.json() as Promise<ShoesData>
      })
      .then((loaded) => {
        if (!cancelled) setData(loaded)
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Data o botách se nepodařilo načíst.')
      })
    return () => { cancelled = true }
  }, [])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }

  const availableCount = data?.shoes.filter((shoe) => bestOffer(shoe)).length ?? 0

  return (
    <div className="deals-shell shoes-shell">
      <header className="deals-topbar">
        <a className="deals-brand" href="./" aria-label="Hlídání bot">
          <span className="deals-brand-mark shoes-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M2 17.5c0-1 .6-1.9 1.5-2.3l1.8-.8c.9-.4 1.6-1.1 2-2l1.1-2.6c.2-.5.8-.7 1.3-.5l1.6.7c.4.2.8.2 1.2 0l.9-.4c.5-.2 1 0 1.2.5l.3.7c.6 1.5 1.9 2.6 3.5 3l1.6.4c.9.2 1.5 1 1.5 1.9V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z" /></svg>
          </span>
          <span>Hlídání <strong>bot</strong></span>
        </a>
        <div className="deals-topbar-actions">
          <button
            type="button"
            className="deals-theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Přepnout na světlý režim' : 'Přepnout na tmavý režim'}
            title={theme === 'dark' ? 'Světlý režim' : 'Tmavý režim'}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {theme === 'dark' ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </>
              ) : (
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              )}
            </svg>
          </button>
        </div>
      </header>

      <main>
        <section className="deals-hero">
          <p className="deals-eyebrow">Cena a sklad ve velikosti 43, kontrola ráno a večer</p>
          <h1>Hlídání <span>bot</span></h1>
          <p className="deals-hero-text">
            Nike.com, Footshop a AD Sport se kontrolují automaticky. adidas.cz, Zalando a About You roboty nepouštějí,
            proto jsou u každé boty odkazy na ruční kontrolu.
          </p>
          <div className="deals-highlights">
            {data ? data.shoes.map((shoe) => {
              const best = bestOffer(shoe)
              return (
                <a className="deals-highlight" href={`#${shoe.id}`} key={shoe.id}>
                  <span className="deals-highlight-title">{shoe.name}</span>
                  <strong>{best ? formatCzk(best.priceCzk!) : '—'}</strong>
                  <span className="deals-highlight-unit">
                    {best ? `skladem ${formatInStores(shoe.offers.filter(isAvailable).length)}` : `ve ${shoe.sizes[0]} není skladem`}
                  </span>
                </a>
              )
            }) : <span className="deals-highlight-unit">načítám…</span>}
          </div>
        </section>

        <section className="deals-toolbar" aria-label="Obchody">
          <span className="deals-toolbar-label">Obchody</span>
          <div className="deals-store-toggles">
            {(data?.stores ?? []).map((store) => (
              <span key={store.id} className="deals-store-toggle is-on">
                <strong>{store.name}</strong>
                <span className={`deals-store-status ${store.ok ? '' : 'is-stale'}`}>
                  {!store.fetchedAt ? 'data zatím nejsou'
                    : store.ok ? `zkontrolováno ${formatDay(store.fetchedAt)}`
                      : `poslední data z ${formatDay(store.fetchedAt)}`}
                </span>
              </span>
            ))}
          </div>
        </section>

        {error && <div className="deals-alert" role="alert">{error}</div>}
        {!data && !error && <div className="deals-empty">Načítám boty…</div>}

        {data && (
          <section className="deals-category">
            <div className="deals-category-heading">
              <div>
                <h2>Hlídané boty</h2>
                <p>U každé boty nejdřív obchody, kde je velikost skladem, od nejlevnějšího</p>
              </div>
              <span className="deals-count">{availableCount} z {data.shoes.length} skladem</span>
            </div>
            <div className="shoe-list">
              {data.shoes.map((shoe) => <ShoeCard key={shoe.id} shoe={shoe} />)}
            </div>
          </section>
        )}
      </main>

      <footer className="deals-footer">
        <RestaurantPromo />
        <SiteLinks />
        <p>
          Ceny a sklad pocházejí z veřejných stránek obchodů{data ? ` (stav k ${formatDay(data.generatedAt)})` : ''}.
          Nike.com prodává v eurech; ceny v korunách jsou přepočtené kurzem ČNB{data?.eurRate ? ` (${data.eurRate.toLocaleString('cs-CZ')} Kč za euro)` : ''}.
        </p>
        <p>
          Sklad se může během dne vyprodat, rozhoduje stav v obchodě. Když se velikost objeví skladem nebo zlevní, přijde
          upozornění jako issue v repozitáři.
        </p>
      </footer>
    </div>
  )
}
