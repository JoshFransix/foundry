import { type Address, type Hash, keccak256, toHex } from 'viem'
import type { ChainEvent, ChainReader, Header } from '../chain/types'

type PendingEvent =
  | { kind: 'cast'; tokenId: bigint; caster: Address; mould: number }
  | { kind: 'transfer'; tokenId: bigint; from: Address; to: Address }

interface Block {
  header: Header
  events: ChainEvent[]
}

export class FakeChain implements ChainReader {
  private blocks: Block[] = []
  calls = { head: 0, header: 0, events: 0 }

  constructor(genesisLabel = 'main') {
    this.push(genesisLabel, [])
  }

  get tip(): bigint {
    return BigInt(this.blocks.length - 1)
  }

  mine(count = 1, events: PendingEvent[] = [], label = 'main'): this {
    for (let i = 0; i < count; i++) this.push(label, i === 0 ? events : [])
    return this
  }

  /** Replaces every block from `number` up with an empty fork of the same length unless told otherwise. */
  reorg(number: bigint, label: string, replacement: PendingEvent[][] = []): this {
    const length = this.blocks.length
    this.blocks = this.blocks.slice(0, Number(number))
    for (let n = Number(number); n < length; n++)
      this.push(label, replacement[n - Number(number)] ?? [])
    return this
  }

  async head(): Promise<bigint> {
    this.calls.head++
    return this.tip
  }

  async header(number: bigint): Promise<Header> {
    this.calls.header++
    const block = this.blocks[Number(number)]
    if (!block) throw new Error(`block ${number} not mined`)
    return block.header
  }

  async events(from: bigint, to: bigint): Promise<ChainEvent[]> {
    this.calls.events++
    return this.blocks.slice(Number(from), Number(to) + 1).flatMap((b) => b.events)
  }

  private push(label: string, pending: PendingEvent[]) {
    const number = BigInt(this.blocks.length)
    const parent = this.blocks.at(-1)?.header.hash ?? (`0x${'0'.repeat(64)}` as Hash)
    const hash = keccak256(toHex(`${label}:${number}:${parent}`))
    const header: Header = {
      number,
      hash,
      parentHash: parent,
      timestamp: 1_766_000_000n + number * 2n,
    }
    const events = pending.map((e, logIndex): ChainEvent => {
      const position = {
        blockNumber: number,
        blockHash: hash,
        txHash: keccak256(toHex(`${hash}:${logIndex}`)),
        logIndex,
      }
      return { ...e, ...position }
    })
    this.blocks.push({ header, events })
  }
}

export function mint(tokenId: bigint, caster: Address, mould = 1): PendingEvent[] {
  return [
    { kind: 'cast', tokenId, caster, mould },
    { kind: 'transfer', tokenId, from: ZERO, to: caster },
  ]
}

export function transfer(tokenId: bigint, from: Address, to: Address): PendingEvent {
  return { kind: 'transfer', tokenId, from, to }
}

export const ZERO: Address = '0x0000000000000000000000000000000000000000'
