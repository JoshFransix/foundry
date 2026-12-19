import { castsAbi } from '@foundry/chain'
import { Inject, Injectable } from '@nestjs/common'
import { createPublicClient, getAbiItem, http, type PublicClient } from 'viem'
import { ENV, type Env } from '../config/env'
import type { ChainEvent, ChainReader, Header } from './types'

const events = [
  getAbiItem({ abi: castsAbi, name: 'Cast' }),
  getAbiItem({ abi: castsAbi, name: 'Transfer' }),
] as const

@Injectable()
export class ViemChainReader implements ChainReader {
  private readonly client: PublicClient

  constructor(@Inject(ENV) private readonly env: Env) {
    this.client = createPublicClient({
      transport: http(env.RPC_URL, { retryCount: 3, retryDelay: 400, timeout: 15_000 }),
    })
  }

  head(): Promise<bigint> {
    return this.client.getBlockNumber({ cacheTime: 0 })
  }

  async header(number: bigint): Promise<Header> {
    const block = await this.client.getBlock({ blockNumber: number })
    return {
      number: block.number,
      hash: block.hash,
      parentHash: block.parentHash,
      timestamp: block.timestamp,
    }
  }

  async events(fromBlock: bigint, toBlock: bigint): Promise<ChainEvent[]> {
    const logs = await this.client.getLogs({
      address: this.env.CASTS_ADDRESS,
      events,
      fromBlock,
      toBlock,
      strict: true,
    })

    return logs.map((log): ChainEvent => {
      const position = {
        blockNumber: log.blockNumber,
        blockHash: log.blockHash,
        txHash: log.transactionHash,
        logIndex: log.logIndex,
      }
      if (log.eventName === 'Cast') {
        const { tokenId, caster, mould } = log.args
        return { kind: 'cast', tokenId, caster, mould, ...position }
      }
      const { tokenId, from, to } = log.args
      return { kind: 'transfer', tokenId, from, to, ...position }
    })
  }
}
