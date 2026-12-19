import { Injectable } from '@nestjs/common'
import type { Hash } from 'viem'
import { PrismaService } from '../prisma/prisma.service'
import type { Batch, Checkpoint, IngestStore } from './types'

@Injectable()
export class PrismaIngestStore implements IngestStore {
  constructor(private readonly prisma: PrismaService) {}

  async cursor(): Promise<Checkpoint | null> {
    const row = await this.prisma.blockHeader.findFirst({ orderBy: { number: 'desc' } })
    return row && toCheckpoint(row)
  }

  async checkpoints(): Promise<Checkpoint[]> {
    const rows = await this.prisma.blockHeader.findMany({ orderBy: { number: 'desc' } })
    return rows.map(toCheckpoint)
  }

  async commit({ casts, transfers, owners, checkpoint, keepCheckpoints }: Batch): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      if (casts.length) await tx.cast.createMany({ data: casts })
      if (transfers.length) await tx.transfer.createMany({ data: transfers })
      for (const { tokenId, owner } of owners) {
        await tx.cast.update({ where: { tokenId }, data: { owner } })
      }

      await tx.blockHeader.upsert({
        where: { number: checkpoint.number },
        create: checkpoint,
        update: { hash: checkpoint.hash, parentHash: checkpoint.parentHash },
      })
      const oldest = await tx.blockHeader.findFirst({
        orderBy: { number: 'desc' },
        skip: keepCheckpoints - 1,
        select: { number: true },
      })
      if (oldest) await tx.blockHeader.deleteMany({ where: { number: { lt: oldest.number } } })
    })
  }

  async rewind(to: Checkpoint | null): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      if (!to) {
        await tx.transfer.deleteMany()
        await tx.cast.deleteMany()
        await tx.blockHeader.deleteMany()
        return
      }

      const above = { gt: to.number }
      await tx.transfer.deleteMany({ where: { blockNumber: above } })
      await tx.cast.deleteMany({ where: { blockNumber: above } })
      await tx.blockHeader.deleteMany({ where: { number: above } })
      await tx.$executeRaw`
        UPDATE "Cast" c SET "owner" = t."to"
        FROM (
          SELECT DISTINCT ON ("tokenId") "tokenId", "to"
          FROM "Transfer"
          ORDER BY "tokenId", "blockNumber" DESC, "logIndex" DESC
        ) t
        WHERE t."tokenId" = c."tokenId" AND c."owner" <> t."to"`
    })
  }
}

function toCheckpoint(row: { number: bigint; hash: string; parentHash: string }): Checkpoint {
  return { number: row.number, hash: row.hash as Hash, parentHash: row.parentHash as Hash }
}
