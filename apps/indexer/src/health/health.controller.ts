import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common'
import { ENV, type Env } from '../config/env'
import { IngestService } from '../ingest/ingest.service'

@Controller('health')
export class HealthController {
  constructor(
    private readonly ingest: IngestService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Get()
  check() {
    const { head, cursor, lastTickAt } = this.ingest.status
    const body = {
      chainId: this.env.CHAIN_ID,
      head: head?.toString() ?? null,
      cursor: cursor?.toString() ?? null,
      lag: head !== null && cursor !== null ? Number(head - cursor) : null,
      lastTickAt: lastTickAt?.toISOString() ?? null,
    }
    const stalled =
      !lastTickAt || Date.now() - lastTickAt.getTime() > this.env.POLL_MS * 10 + 30_000
    if (stalled) throw new ServiceUnavailableException(body)
    return body
  }
}
