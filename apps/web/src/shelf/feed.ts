import type { Address, Hash } from 'viem'
import { CAPACITY } from './slots'
import { type ShelfCast, useShelf } from './store'

export const indexerUrl = process.env.NEXT_PUBLIC_INDEXER_URL?.replace(/\/$/, '') || undefined

interface CastView {
  tokenId: string
  mould: number
  caster: Address
  owner: Address
  castAt: string
  txHash: Hash
  blockNumber: string
}

const fromView = (view: CastView): ShelfCast => ({
  tokenId: BigInt(view.tokenId),
  caster: view.caster,
  mould: view.mould,
  castAt: view.castAt,
  txHash: view.txHash,
})

async function latest(): Promise<ShelfCast[]> {
  const response = await fetch(`${indexerUrl}/casts?limit=${CAPACITY}`)
  if (!response.ok) throw new Error(`indexer answered ${response.status}`)
  const page = (await response.json()) as { items: CastView[] }
  return page.items.map(fromView)
}

/** Fills the shelf from the indexer and keeps it live. Without an indexer the shelf stays empty. */
export function startShelfFeed(): () => void {
  if (!indexerUrl) return () => undefined
  const { seed, reset, arrive } = useShelf.getState()
  const load = (apply: (list: ShelfCast[]) => void) =>
    latest()
      .then(apply)
      .catch((error: unknown) => console.warn('shelf:', error))

  // The stream opens first so a cast that confirms while the list loads still arrives.
  const stream = new EventSource(`${indexerUrl}/casts/stream`)
  stream.addEventListener('cast', (event) => arrive(fromView(JSON.parse(event.data) as CastView)))
  stream.addEventListener('reorg', () => void load(reset))
  void load(seed)

  return () => stream.close()
}
