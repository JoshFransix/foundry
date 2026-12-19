import type { Address, Hash } from 'viem'

export interface Checkpoint {
  number: bigint
  hash: Hash
  parentHash: Hash
}

export interface CastRow {
  tokenId: bigint
  mould: number
  caster: Address
  owner: Address
  castAt: Date
  blockNumber: bigint
  blockHash: Hash
  txHash: Hash
  logIndex: number
}

export interface TransferRow {
  blockNumber: bigint
  logIndex: number
  tokenId: bigint
  from: Address
  to: Address
  txHash: Hash
}

export interface Batch {
  casts: CastRow[]
  transfers: TransferRow[]
  /** Final owners for tokens minted in an earlier batch. */
  owners: Array<{ tokenId: bigint; owner: Address }>
  checkpoint: Checkpoint
  keepCheckpoints: number
}

export interface IngestStore {
  cursor(): Promise<Checkpoint | null>
  /** Newest first. */
  checkpoints(): Promise<Checkpoint[]>
  commit(batch: Batch): Promise<void>
  /** Drops everything above `to`, or everything when `to` is null. */
  rewind(to: Checkpoint | null): Promise<void>
}

export const INGEST_STORE = Symbol('INGEST_STORE')
