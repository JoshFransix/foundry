import { readdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const root = new URL('../.next/static/', import.meta.url)
const markers = ['theatrejs-studio-root', 'createContentOfSaveFile', 'SequenceEditorPanel']

async function* files(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* files(path)
    else if (path.endsWith('.js')) yield path
  }
}

let offenders = []
let raw = 0
let gzip = 0
for await (const file of files(root.pathname.replace(/^\/(\w:)/, '$1'))) {
  const source = await readFile(file)
  raw += (await stat(file)).size
  gzip += gzipSync(source).length
  const text = source.toString()
  if (markers.some((m) => text.includes(m))) offenders.push(file)
}

const kb = (n) => `${(n / 1024).toFixed(0)} KB`
console.log(`client js: ${kb(raw)} raw, ${kb(gzip)} gzip across all chunks`)

if (offenders.length) {
  console.error('Theatre Studio leaked into the production bundle:')
  for (const file of offenders) console.error(`  ${file}`)
  process.exit(1)
}
console.log('no Theatre Studio code in the production bundle')
