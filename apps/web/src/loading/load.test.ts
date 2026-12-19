import { describe, expect, it } from 'vitest'
import { assetBuffer, loadAssets } from './load'

function streamOf(chunks: number[]): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const size of chunks) controller.enqueue(new Uint8Array(size).fill(7))
      controller.close()
    },
  })
  return new Response(body)
}

describe('loadAssets', () => {
  it('reports progress from bytes received and keeps the buffers', async () => {
    const progress: number[] = []
    const fake = (async (url: string) =>
      url === '/a.glb' ? streamOf([100, 300]) : streamOf([600])) as typeof fetch

    await loadAssets(
      [
        { url: '/a.glb', bytes: 400 },
        { url: '/b.ktx2', bytes: 600 },
      ],
      (p) => progress.push(p),
      fake,
    )

    expect(progress.at(-1)).toBe(1)
    expect(progress.slice(0, -1).every((p, i, all) => p < 1 && (i === 0 || p >= all[i - 1]!))).toBe(
      true,
    )
    expect(progress).toContain(0.1)
    expect(assetBuffer('/a.glb').byteLength).toBe(400)
    expect(new Uint8Array(assetBuffer('/b.ktx2'))[0]).toBe(7)
  })

  it('finishes straight away with nothing to load', async () => {
    const progress: number[] = []
    await loadAssets([], (p) => progress.push(p))
    expect(progress).toEqual([1])
  })

  it('fails loudly on a bad response', async () => {
    const fake = (async () => new Response(null, { status: 404 })) as typeof fetch
    await expect(loadAssets([{ url: '/missing.glb', bytes: 1 }], () => {}, fake)).rejects.toThrow(
      '/missing.glb failed with 404',
    )
  })

  it('throws when reading an asset that was never loaded', () => {
    expect(() => assetBuffer('/nope.glb')).toThrow('not preloaded')
  })
})
