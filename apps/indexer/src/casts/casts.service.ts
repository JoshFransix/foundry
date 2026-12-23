import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { type CastView, toView } from './view'

export interface Page {
  items: CastView[]
  nextCursor: string | null
}

const REPLAY_LIMIT = 200

@Injectable()
export class CastsService {
  constructor(private readonly prisma: PrismaService) {}

  async page(limit: number, before?: bigint): Promise<Page> {
    const rows = await this.prisma.cast.findMany({
      where: before === undefined ? undefined : { tokenId: { lt: before } },
      orderBy: { tokenId: 'desc' },
      take: limit + 1,
    })
    const more = rows.length > limit
    const items = (more ? rows.slice(0, limit) : rows).map(toView)
    const last = items.at(-1)
    return { items, nextCursor: more && last ? encodeCursor(BigInt(last.tokenId)) : null }
  }

  async one(tokenId: bigint): Promise<CastView | null> {
    const row = await this.prisma.cast.findUnique({ where: { tokenId } })
    return row ? toView(row) : null
  }

  async after(tokenId: bigint): Promise<CastView[]> {
    const rows = await this.prisma.cast.findMany({
      where: { tokenId: { gt: tokenId } },
      orderBy: { tokenId: 'asc' },
      take: REPLAY_LIMIT,
    })
    return rows.map(toView)
  }
}

export function encodeCursor(tokenId: bigint): string {
  return Buffer.from(tokenId.toString()).toString('base64url')
}

export function decodeCursor(cursor: string): bigint | null {
  const raw = Buffer.from(cursor, 'base64url').toString()
  return /^\d{1,78}$/.test(raw) ? BigInt(raw) : null
}
