// Optimises Blender exports in assets/source into public/models and rewrites the loader manifest.
// KTX2 encoding needs toktx (KTX-Software) on PATH.
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = fileURLToPath(new URL('..', import.meta.url))
const source = join(app, 'assets/source')
const tiers = [
  { name: 'desktop', textureSize: 2048 },
  { name: 'mobile', textureSize: 1024 },
]

try {
  execFileSync('toktx', ['--version'], { stdio: 'ignore' })
} catch {
  console.error('toktx not found. Install KTX-Software and make sure toktx is on PATH.')
  process.exit(1)
}

const inputs = (await readdir(source)).filter((f) => ['.glb', '.ktx2'].includes(extname(f)))
const manifest = {}

for (const tier of tiers) {
  const out = join(app, 'public/models', tier.name)
  await mkdir(out, { recursive: true })
  manifest[tier.name] = []

  for (const file of inputs) {
    const from = join(source, file)
    const to = join(out, file)
    if (extname(file) === '.glb') {
      execFileSync(
        'pnpm',
        [
          'exec',
          'gltf-transform',
          'optimize',
          from,
          to,
          '--compress',
          'meshopt',
          '--texture-compress',
          'ktx2',
          '--texture-size',
          String(tier.textureSize),
        ],
        { stdio: 'inherit', cwd: app, shell: process.platform === 'win32' },
      )
    } else {
      await copyFile(from, to)
    }
    const { size } = await stat(to)
    manifest[tier.name].push({ url: `/models/${tier.name}/${basename(file)}`, bytes: size })
    console.log(`${tier.name.padEnd(8)} ${file.padEnd(28)} ${(size / 1024).toFixed(0)} KB`)
  }
}

const list = (entries) =>
  entries.length
    ? `[\n${entries.map((e) => `  { url: '${e.url}', bytes: ${e.bytes} },`).join('\n')}\n]`
    : '[]'

await writeFile(
  join(app, 'src/loading/manifest.ts'),
  `// Written by scripts/build-assets.mjs. Sizes are the served byte counts the loader measures against.
import type { AssetEntry } from './load'

export const desktopAssets: AssetEntry[] = ${list(manifest.desktop)}
export const mobileAssets: AssetEntry[] = ${list(manifest.mobile)}
`,
)

for (const tier of tiers) {
  const total = manifest[tier.name].reduce((n, e) => n + e.bytes, 0)
  console.log(`${tier.name} total: ${(total / 1024 / 1024).toFixed(2)} MB`)
}
