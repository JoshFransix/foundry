import { Module } from '@nestjs/common'
import { CastsModule } from './casts/casts.module'
import { ConfigModule } from './config/config.module'
import { HealthModule } from './health/health.module'
import { IngestModule } from './ingest/ingest.module'
import { PrismaModule } from './prisma/prisma.module'

@Module({
  imports: [ConfigModule, PrismaModule, CastsModule, IngestModule, HealthModule],
})
export class AppModule {}
