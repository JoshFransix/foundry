import type { Address } from 'viem'
import type { ChainEvent, ChainReader, Header } from '../chain/types'
import type { Batch, CastRow, Checkpoint, IngestStore, TransferRow } from './types'

export interface FollowerOptions {
  startBlock: bigint
  confirmations: number
  range: bigint
  checkpoints: number
}

export type Step =
  | { kind: 'idle'; head: bigint; cursor: bigint }
  | { kind: 'advanced'; head: bigint; cursor: bigint; behind: boolean; casts: CastRow[] }
  | { kind: 'rewound'; head: bigint; cursor: bigint; depth: bigint }
  | { kind: 'stale'; head: bigint; cursor: bigint }

export class Follower {
  constructor(
    private readonly chain: ChainReader,
    private readonly store: IngestStore,
    private readonly options: FollowerOptions,
  ) {}

  async step(): Promise<Step> {
    const [head, cursor] = await Promise.all([this.chain.head(), this.store.cursor()])
    const from = cursor?.number ?? this.options.startBlock - 1n

    if (cursor) {
      const current = await this.chain.header(cursor.number)
      if (current.hash !== cursor.hash) return this.rewind(head, cursor)
    }

    const safe = head - BigInt(this.options.confirmations)
    if (safe <= from) return { kind: 'idle', head, cursor: from }

    const to = from + this.options.range < safe ? from + this.options.range : safe
    const end = await this.chain.header(to)
    if (cursor && to === cursor.number + 1n && end.parentHash !== cursor.hash) {
      return this.rewind(head, cursor)
    }

    const events = (await this.chain.events(from + 1n, to)).sort(byPosition)
    // The range was read in two calls; if the tip block moved between them, read it again.
    if (events.some((e) => e.blockNumber === to && e.blockHash !== end.hash)) {
      return { kind: 'stale', head, cursor: from }
    }

    const batch = await this.batch(events, end)
    await this.store.commit(batch)
    return { kind: 'advanced', head, cursor: to, behind: to < safe, casts: batch.casts }
  }

  private async rewind(head: bigint, cursor: Checkpoint): Promise<Step> {
    for (const checkpoint of await this.store.checkpoints()) {
      if (checkpoint.number >= cursor.number) continue
      const current = await this.chain.header(checkpoint.number)
      if (current.hash === checkpoint.hash) {
        await this.store.rewind(checkpoint)
        return {
          kind: 'rewound',
          head,
          cursor: checkpoint.number,
          depth: cursor.number - checkpoint.number,
        }
      }
    }

    // Deeper than every checkpoint we kept: start over from the deploy block.
    const restart = this.options.startBlock - 1n
    await this.store.rewind(null)
    return { kind: 'rewound', head, cursor: restart, depth: cursor.number - restart }
  }

  private async batch(events: ChainEvent[], end: Header): Promise<Batch> {
    const castBlocks = new Set(events.filter((e) => e.kind === 'cast').map((e) => e.blockNumber))
    castBlocks.delete(end.number)
    const times = new Map<bigint, bigint>([[end.number, end.timestamp]])
    const headers = await Promise.all([...castBlocks].map((n) => this.chain.header(n)))
    for (const h of headers) times.set(h.number, h.timestamp)

    const casts = new Map<bigint, CastRow>()
    const transfers: TransferRow[] = []
    const owners = new Map<bigint, Address>()

    for (const e of events) {
      if (e.kind === 'cast') {
        casts.set(e.tokenId, {
          tokenId: e.tokenId,
          mould: e.mould,
          caster: e.caster,
          owner: e.caster,
          castAt: new Date(Number(times.get(e.blockNumber)) * 1000),
          blockNumber: e.blockNumber,
          blockHash: e.blockHash,
          txHash: e.txHash,
          logIndex: e.logIndex,
        })
      } else {
        transfers.push({
          blockNumber: e.blockNumber,
          logIndex: e.logIndex,
          tokenId: e.tokenId,
          from: e.from,
          to: e.to,
          txHash: e.txHash,
        })
        owners.set(e.tokenId, e.to)
      }
    }

    for (const [tokenId, owner] of owners) {
      const fresh = casts.get(tokenId)
      if (!fresh) continue
      fresh.owner = owner
      owners.delete(tokenId)
    }

    return {
      casts: [...casts.values()],
      transfers,
      owners: [...owners].map(([tokenId, owner]) => ({ tokenId, owner })),
      checkpoint: { number: end.number, hash: end.hash, parentHash: end.parentHash },
      keepCheckpoints: this.options.checkpoints,
    }
  }
}

function byPosition(a: ChainEvent, b: ChainEvent): number {
  if (a.blockNumber !== b.blockNumber) return a.blockNumber < b.blockNumber ? -1 : 1
  return a.logIndex - b.logIndex
}
