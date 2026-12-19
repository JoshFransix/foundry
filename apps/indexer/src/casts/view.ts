import type { CastRow } from '../ingest/types'

export interface CastView {
  tokenId: string
  mould: number
  caster: string
  owner: string
  castAt: string
  txHash: string
  blockNumber: string
}

type CastLike = Pick<CastRow, 'tokenId' | 'mould' | 'castAt' | 'blockNumber'> & {
  caster: string
  owner: string
  txHash: string
}

export function toView(cast: CastLike): CastView {
  return {
    tokenId: cast.tokenId.toString(),
    mould: cast.mould,
    caster: cast.caster,
    owner: cast.owner,
    castAt: cast.castAt.toISOString(),
    txHash: cast.txHash,
    blockNumber: cast.blockNumber.toString(),
  }
}
