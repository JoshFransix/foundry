import { readFile, writeFile } from 'node:fs/promises'

const artifact = new URL('../out/Casts.sol/Casts.json', import.meta.url)
const target = new URL('../../chain/src/abi.ts', import.meta.url)

const { abi } = JSON.parse(await readFile(artifact, 'utf8'))
const body = JSON.stringify(abi, null, 2)
  .replace(/"(\w+)":/g, '$1:')
  .replaceAll('"', "'")

await writeFile(target, `export const castsAbi = ${body} as const\n`)
console.log(`wrote ${abi.length} entries to packages/chain/src/abi.ts`)
