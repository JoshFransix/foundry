import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Headers,
  type MessageEvent,
  NotFoundException,
  Param,
  Query,
  Sse,
} from '@nestjs/common'
import { EMPTY, from, interval, map, merge, mergeMap, type Observable } from 'rxjs'
import { z } from 'zod'
import { CastStream, type StreamEvent } from './cast-stream'
import { CastsService, decodeCursor, type Page } from './casts.service'
import type { CastView } from './view'

const HEARTBEAT_MS = 20_000

const pageQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z.string().max(120).optional(),
})

@Controller('casts')
export class CastsController {
  constructor(
    private readonly casts: CastsService,
    private readonly stream: CastStream,
  ) {}

  @Get()
  async list(@Query() query: Record<string, string>): Promise<Page> {
    const parsed = pageQuery.safeParse(query)
    if (!parsed.success) throw new BadRequestException(z.flattenError(parsed.error).fieldErrors)

    const { limit, cursor } = parsed.data
    const before = cursor === undefined ? undefined : decodeCursor(cursor)
    if (before === null) throw new BadRequestException({ cursor: ['malformed cursor'] })
    return this.casts.page(limit, before)
  }

  @Sse('stream')
  @Header('X-Accel-Buffering', 'no')
  live(@Headers('last-event-id') lastEventId?: string): Observable<MessageEvent> {
    const resumeFrom = lastEventId && /^\d{1,78}$/.test(lastEventId) ? BigInt(lastEventId) : null

    // Replay and live run side by side so nothing is lost while the replay query runs.
    // Clients key casts by token id, so a cast arriving on both is harmless.
    const replay$ =
      resumeFrom === null
        ? EMPTY
        : from(this.casts.after(resumeFrom)).pipe(
            mergeMap((casts) => casts.map((cast): StreamEvent => ({ type: 'cast', cast }))),
          )

    return merge(
      merge(replay$, this.stream.events$).pipe(map(toMessage)),
      interval(HEARTBEAT_MS).pipe(map((): MessageEvent => ({ type: 'ping', data: '' }))),
    )
  }

  // Declared after the stream so /casts/stream never reaches it.
  @Get(':id')
  async one(@Param('id') id: string): Promise<CastView> {
    if (!/^[1-9]\d{0,77}$/.test(id)) throw new BadRequestException({ id: ['expected a token id'] })
    const cast = await this.casts.one(BigInt(id))
    if (!cast) throw new NotFoundException()
    return cast
  }
}

function toMessage(event: StreamEvent): MessageEvent {
  return event.type === 'cast'
    ? { type: 'cast', id: event.cast.tokenId, data: event.cast }
    : { type: 'reorg', data: { blockNumber: event.blockNumber } }
}
