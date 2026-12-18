// Store pages and JSON endpoints are fetched like a browser asks for them.
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Fetches a URL with a browser user agent, a timeout and a few retries on network errors,
 * HTTP 429 and 5xx. Other statuses are returned to the caller unchanged.
 * @returns {Promise<{ status: number, text: string }>}
 */
export async function request(url, { headers = {}, attempts = 3 } = {}) {
  let lastError
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json, text/plain, */*', 'Accept-Language': 'cs-CZ,cs;q=0.9', ...headers },
        signal: AbortSignal.timeout(30_000),
      })
      const text = await response.text()
      if (response.status === 429 || response.status >= 500) throw new Error(`HTTP ${response.status} pro ${url}`)
      return { status: response.status, text }
    } catch (error) {
      lastError = error
      if (attempt < attempts) await wait(1500 * attempt)
    }
  }
  throw lastError
}

export async function getJson(url, options) {
  const { status, text } = await request(url, options)
  if (status !== 200) throw new Error(`HTTP ${status} pro ${url}`)
  return JSON.parse(text)
}

/** HTML of a page, or null when the store answers 404 (the product or category does not exist). */
export async function getHtml(url) {
  const { status, text } = await request(url, { headers: { Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' } })
  if (status === 404) return null
  if (status !== 200) throw new Error(`HTTP ${status} pro ${url}`)
  return text
}

/** Decodes the few HTML entities that appear in names and labels. */
export function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}
