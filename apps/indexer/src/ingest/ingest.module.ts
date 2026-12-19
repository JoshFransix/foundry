import { Module } from '@nestjs/common'
import { CastsModule } from '../casts/casts.module'
import { ChainModule } from '../chain/chain.module'
import { IngestService } from './ingest.service'
import { PrismaIngestStore } from './prisma-ingest-store'
import { INGEST_STORE } from './types'

@Module({
  imports: [ChainModule, CastsModule],
  providers: [IngestService, { provide: INGEST_STORE, useClass: PrismaIngestStore }],
  exports: [IngestService],
})
export class IngestModule {}
