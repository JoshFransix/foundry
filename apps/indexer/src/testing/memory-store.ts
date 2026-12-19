import type { Batch, CastRow, Checkpoint, IngestStore, TransferRow } from '../ingest/types'

export class MemoryStore implements IngestStore {
  casts = new Map<bigint, CastRow>()
  transfers: TransferRow[] = []
  headers: Checkpoint[] = []

  async cursor(): Promise<Checkpoint | null> {
    return this.headers.at(-1) ?? null
  }

  async checkpoints(): Promise<Checkpoint[]> {
    return [...this.headers].reverse()
  }

  async commit({ casts, transfers, owners, checkpoint, keepCheckpoints }: Batch): Promise<void> {
    for (const cast of casts) {
      if (this.casts.has(cast.tokenId)) throw new Error(`duplicate cast ${cast.tokenId}`)
      this.casts.set(cast.tokenId, { ...cast })
    }
    for (const t of transfers) {
      if (!this.casts.has(t.tokenId)) throw new Error(`transfer for unknown token ${t.tokenId}`)
      this.transfers.push(t)
    }
    for (const { tokenId, owner } of owners) this.casts.get(tokenId)!.owner = owner
    this.headers = [
      ...this.headers.filter((h) => h.number !== checkpoint.number),
      checkpoint,
    ].slice(-keepCheckpoints)
  }

  async rewind(to: Checkpoint | null): Promise<void> {
    const keep = to?.number ?? -1n
    this.transfers = this.transfers.filter((t) => t.blockNumber <= keep)
    for (const [id, cast] of this.casts) if (cast.blockNumber > keep) this.casts.delete(id)
    this.headers = this.headers.filter((h) => h.number <= keep)
    for (const cast of this.casts.values()) {
      const last = this.transfers.filter((t) => t.tokenId === cast.tokenId).at(-1)
      if (last) cast.owner = last.to
    }
  }

  owner(tokenId: bigint) {
    return this.casts.get(tokenId)?.owner
  }
}
