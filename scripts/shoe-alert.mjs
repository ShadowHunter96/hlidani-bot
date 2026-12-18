// Compares shoes.json before and after `npm run update-shoes` and writes a message about shoes that
// became available in the wanted size or got cheaper. Each change is announced once.
// Shoes that can be bought for less than PRICE_LIMIT_CZK get a message of their own.
// Usage: node scripts/shoe-alert.mjs <shoes.json before> <shoes.json after> <message body out> <limit message body out>
// In GitHub Actions it sets the step outputs `count`, `subject`, `limit_count` and `limit_subject`.
import { appendFile, readFile, writeFile } from 'node:fs/promises'
import { alertMessage, limitMessage, offersUnderLimit, shoeChanges } from './shoes/alert.mjs'
import { PRICE_LIMIT_CZK } from './shoes/config.mjs'

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

const [beforePath, afterPath, bodyPath, limitBodyPath] = process.argv.slice(2)
const before = await readJson(beforePath)
const after = await readJson(afterPath)
const changes = after ? shoeChanges(before, after) : []
if (changes.length > 0) {
  const message = alertMessage(changes, after)
  await writeFile(bodyPath, message.body)
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `subject=${message.subject}\n`)
  console.log(`${message.subject}\n\n${message.body}`)
} else {
  console.log('U hlídaných bot se nic nezměnilo.')
}
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `count=${changes.length}\n`)

const cheap = after && limitBodyPath ? offersUnderLimit(before, after, PRICE_LIMIT_CZK) : []
if (cheap.length > 0) {
  const message = limitMessage(cheap, after, PRICE_LIMIT_CZK)
  await writeFile(limitBodyPath, message.body)
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `limit_subject=${message.subject}\n`)
  console.log(`${message.subject}\n\n${message.body}`)
} else {
  console.log(`Nic nového pod ${PRICE_LIMIT_CZK} Kč.`)
}
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `limit_count=${cheap.length}\n`)
