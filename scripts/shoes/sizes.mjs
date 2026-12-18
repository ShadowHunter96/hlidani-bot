// Stores write sizes as "43", "EUR 43", "43,5", "43 1/3" or "43⅓"; this compares them.

const FRACTIONS = { '⅓': ' 1/3', '⅔': ' 2/3', '½': '.5' }

/** "EUR 43,5" → "43.5", "43⅓" → "43 1/3". */
export function normalizeSize(label) {
  return String(label ?? '')
    .replace(/[⅓⅔½]/g, (fraction) => FRACTIONS[fraction])
    .replace(/^\s*(EUR|EU)\s*/i, '')
    .replace(',', '.')
    .replace(/\s+/g, ' ')
    .trim()
}

export function sizeMatches(label, sizes) {
  const size = normalizeSize(label)
  return sizes.some((wanted) => normalizeSize(wanted) === size)
}
