// Compares shoes.json before and after `npm run update-shoes` and writes a message about shoes that
// became available in the wanted size or got cheaper. Each change is announced once.
// Usage: node scripts/shoe-alert.mjs <shoes.json before> <shoes.json after> <message body out>
// In GitHub Actions it sets the step outputs `count` and `subject`.
import { appendFile, readFile, writeFile } from 'node:fs/promises'
import { alertMessage, shoeChanges } from './shoes/alert.mjs'

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

const [beforePath, afterPath, bodyPath] = process.argv.slice(2)
const after = await readJson(afterPath)
const changes = after ? shoeChanges(await readJson(beforePath), after) : []
if (changes.length > 0) {
  const message = alertMessage(changes, after)
  await writeFile(bodyPath, message.body)
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `subject=${message.subject}\n`)
  console.log(`${message.subject}\n\n${message.body}`)
} else {
  console.log('U hlídaných bot se nic nezměnilo.')
}
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `count=${changes.length}\n`)
