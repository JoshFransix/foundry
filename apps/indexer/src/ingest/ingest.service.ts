import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common'
import { CastStream } from '../casts/cast-stream'
import { toView } from '../casts/view'
import { CHAIN_READER, type ChainReader } from '../chain/types'
import { ENV, type Env } from '../config/env'
import { Follower } from './follower'
import { INGEST_STORE, type IngestStore } from './types'

export interface IngestStatus {
  head: bigint | null
  cursor: bigint | null
  lastTickAt: Date | null
}

const MAX_BACKOFF_MS = 60_000

@Injectable()
export class IngestService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(IngestService.name)
  private readonly follower: Follower
  private timer: NodeJS.Timeout | undefined
  private stopped = false
  private failures = 0
  private current: IngestStatus = { head: null, cursor: null, lastTickAt: null }

  constructor(
    @Inject(CHAIN_READER) chain: ChainReader,
    @Inject(INGEST_STORE) store: IngestStore,
    @Inject(ENV) private readonly env: Env,
    private readonly stream: CastStream,
  ) {
    this.follower = new Follower(chain, store, {
      startBlock: env.START_BLOCK,
      confirmations: env.CONFIRMATIONS,
      range: env.LOG_RANGE,
      checkpoints: env.CHECKPOINTS,
    })
  }

  get status(): IngestStatus {
    return this.current
  }

  onApplicationBootstrap() {
    this.schedule(0)
  }

  onApplicationShutdown() {
    this.stopped = true
    clearTimeout(this.timer)
  }

  private schedule(ms: number) {
    if (!this.stopped) this.timer = setTimeout(() => void this.tick(), ms)
  }

  private async tick() {
    let delay = this.env.POLL_MS
    try {
      const step = await this.follower.step()
      this.failures = 0
      this.current = { head: step.head, cursor: step.cursor, lastTickAt: new Date() }

      if (step.kind === 'advanced') {
        for (const cast of step.casts) this.stream.cast(toView(cast))
        if (step.behind) delay = 0
      } else if (step.kind === 'rewound') {
        this.logger.warn(`Reorg: rewound ${step.depth} blocks to ${step.cursor}`)
        this.stream.reorg(step.cursor)
        delay = 0
      }
    } catch (error) {
      this.failures += 1
      delay = Math.min(this.env.POLL_MS * 2 ** this.failures, MAX_BACKOFF_MS)
      const reason = error instanceof Error ? error.message : String(error)
      this.logger.error(`Tick failed (${this.failures} in a row, retry in ${delay}ms): ${reason}`)
    }
    this.schedule(delay)
  }
}
