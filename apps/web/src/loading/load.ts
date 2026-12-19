export interface AssetEntry {
  url: string
  bytes: number
}

const buffers = new Map<string, ArrayBuffer>()

export function assetBuffer(url: string): ArrayBuffer {
  const buffer = buffers.get(url)
  if (!buffer) throw new Error(`${url} was not preloaded`)
  return buffer
}

/** Streams every asset and reports progress from bytes received against the manifest sizes. */
export async function loadAssets(
  entries: readonly AssetEntry[],
  onProgress: (fraction: number) => void,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const total = entries.reduce((sum, e) => sum + e.bytes, 0)
  let received = 0

  await Promise.all(
    entries.map(async ({ url }) => {
      if (buffers.has(url)) return
      const response = await fetchImpl(url)
      if (!response.ok || !response.body) throw new Error(`${url} failed with ${response.status}`)

      const reader = response.body.getReader()
      const chunks: Uint8Array[] = []
      let size = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        size += value.byteLength
        received += value.byteLength
        onProgress(total === 0 ? 0 : Math.min(received / total, 0.999))
      }

      const joined = new Uint8Array(size)
      let offset = 0
      for (const chunk of chunks) {
        joined.set(chunk, offset)
        offset += chunk.byteLength
      }
      buffers.set(url, joined.buffer)
    }),
  )

  onProgress(1)
}
