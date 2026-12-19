import { Module } from '@nestjs/common'
import { CastStream } from './cast-stream'
import { CastsController } from './casts.controller'
import { CastsService } from './casts.service'

@Module({
  controllers: [CastsController],
  providers: [CastsService, CastStream],
  exports: [CastStream],
})
export class CastsModule {}
