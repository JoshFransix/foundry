// Renders one frame per chapter from the Full tier into public/stills, for the Still tier.
// Run against a production build that can reach the indexer, so the shelf shows real casts:
//   node scripts/render-stills.mjs [url]
// Set CHROME to the browser binary if it is not in the usual place.
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const FRAMES = ['floor', 'heat', 'moulds', 'pour', 'shelf']
const VIEWPORT = { width: 1440, height: 900, scale: 1.5 }
const SETTLE_MS = 10_000

const url = process.argv[2] ?? 'http://localhost:3001'
const out = fileURLToPath(new URL('../public/stills/', import.meta.url))
const chrome =
  process.env.CHROME ??
  {
    win32: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  }[process.platform] ??
  'google-chrome'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const port = 9400 + Math.floor(Math.random() * 400)
const browser = spawn(chrome, [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'stills-'))}`,
  '--hide-scrollbars',
  `--window-size=${VIEWPORT.width},${VIEWPORT.height}`,
  'about:blank',
])

try {
  let page
  for (let i = 0; i < 50 && !page; i++) {
    await sleep(200)
    page = await fetch(`http://127.0.0.1:${port}/json`)
      .then((r) => r.json())
      .then((targets) => targets.find((t) => t.type === 'page'))
      .catch(() => undefined)
  }
  if (!page) throw new Error(`Chrome did not start (${chrome})`)

  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((resolve) => ws.addEventListener('open', resolve))
  let id = 0
  const pending = new Map()
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data)
    pending.get(msg.id)?.(msg)
    pending.delete(msg.id)
  })
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      pending.set(++id, resolve)
      ws.send(JSON.stringify({ id, method, params }))
    })
  const evaluate = async (expression) =>
    (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result
      ?.result?.value

  await send('Emulation.setDeviceMetricsOverride', {
    width: VIEWPORT.width,
    height: VIEWPORT.height,
    deviceScaleFactor: VIEWPORT.scale,
    mobile: false,
  })
  await send('Page.navigate', { url: `${url}/?tier=full` })
  await sleep(SETTLE_MS)

  for (const [i, name] of FRAMES.entries()) {
    const progress = i / (FRAMES.length - 1)
    await evaluate(
      `window.scrollTo(0, ${progress} * (document.documentElement.scrollHeight - innerHeight)); true`,
    )
    await sleep(SETTLE_MS)
    // The clip is in page coordinates, so the fixed canvas needs the scroll offset added back.
    const clip = await evaluate(`(() => {
      const r = document.querySelector('canvas').getBoundingClientRect()
      return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height, scale: 1 }
    })()`)
    const shot = await send('Page.captureScreenshot', { format: 'png', clip })
    const webp = await evaluate(`(async () => {
      const img = new Image()
      img.src = 'data:image/png;base64,${shot.result.data}'
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      canvas.getContext('2d').drawImage(img, 0, 0)
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.8))
      const bytes = new Uint8Array(await blob.arrayBuffer())
      let binary = ''
      for (const b of bytes) binary += String.fromCharCode(b)
      return btoa(binary)
    })()`)
    writeFileSync(join(out, `${name}.webp`), Buffer.from(webp, 'base64'))
    console.log(`${name}.webp`)
  }
  ws.close()
} finally {
  browser.kill()
}
