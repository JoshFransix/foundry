import { Injectable } from '@nestjs/common'
import { Subject } from 'rxjs'
import type { CastView } from './view'

export type StreamEvent = { type: 'cast'; cast: CastView } | { type: 'reorg'; blockNumber: string }

@Injectable()
export class CastStream {
  private readonly subject = new Subject<StreamEvent>()
  readonly events$ = this.subject.asObservable()

  cast(cast: CastView) {
    this.subject.next({ type: 'cast', cast })
  }

  reorg(blockNumber: bigint) {
    this.subject.next({ type: 'reorg', blockNumber: blockNumber.toString() })
  }
}
