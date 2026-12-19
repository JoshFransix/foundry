import type { Address, Hash } from 'viem'

export interface Header {
  number: bigint
  hash: Hash
  parentHash: Hash
  timestamp: bigint
}

interface LogPosition {
  blockNumber: bigint
  blockHash: Hash
  txHash: Hash
  logIndex: number
}

export interface CastEvent extends LogPosition {
  kind: 'cast'
  tokenId: bigint
  caster: Address
  mould: number
}

export interface TransferEvent extends LogPosition {
  kind: 'transfer'
  tokenId: bigint
  from: Address
  to: Address
}

export type ChainEvent = CastEvent | TransferEvent

export interface ChainReader {
  head(): Promise<bigint>
  header(number: bigint): Promise<Header>
  events(from: bigint, to: bigint): Promise<ChainEvent[]>
}

export const CHAIN_READER = Symbol('CHAIN_READER')
