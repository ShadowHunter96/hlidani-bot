// Nike.com/cz sells in euros; prices are compared in crowns at the Czech National Bank's daily rate.
import { request } from './http.mjs'

const CNB_RATES = 'https://www.cnb.cz/cs/financni-trhy/devizovy-trh/kurzy-devizoveho-trhu/kurzy-devizoveho-trhu/denni_kurz.txt'

/** Crowns for one unit of `currency` from the ČNB daily rate list ("EMU|euro|1|EUR|24,330"). */
export function parseCnbRate(text, currency) {
  for (const line of text.split('\n')) {
    const [, , amount, code, rate] = line.trim().split('|')
    if (code === currency) return Number(rate.replace(',', '.')) / Number(amount)
  }
  throw new Error(`Kurzovní lístek ČNB neobsahuje ${currency}.`)
}

export async function eurRate() {
  const { status, text } = await request(CNB_RATES, { headers: { Accept: 'text/plain' } })
  if (status !== 200) throw new Error(`HTTP ${status} pro kurzovní lístek ČNB`)
  return parseCnbRate(text, 'EUR')
}
