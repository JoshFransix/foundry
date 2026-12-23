'use client'

import { shortAddress } from '@foundry/chain'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { indexerUrl, startShelfFeed } from '@/shelf/feed'
import { useShelf } from '@/shelf/store'
import styles from './latest-casts.module.css'

const SHOWN = 6
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
]

function ago(iso: string | undefined, now: number): string | null {
  if (!iso) return null
  const seconds = Math.round((Date.parse(iso) - now) / 1000)
  for (const [unit, size] of STEPS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}

export function LatestCasts() {
  const casts = useShelf((s) => s.casts)
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => startShelfFeed(), [])
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 30_000)
    return () => clearInterval(timer)
  }, [])

  if (!indexerUrl) return null
  const newest = casts[0]

  return (
    <div className={styles.latest}>
      <p className={styles.count}>
        {newest
          ? `${newest.tokenId} ${newest.tokenId === 1n ? 'cast' : 'casts'} so far`
          : 'Nothing on the shelf yet. The first cast goes here.'}
      </p>
      {casts.length > 0 && (
        <ol className={styles.list}>
          {casts.slice(0, SHOWN).map((cast) => (
            <li key={cast.tokenId.toString()}>
              <Link href={`/casts/${cast.tokenId}`} className={styles.row}>
                <span className={styles.id}>#{cast.tokenId.toString()}</span>
                <span>{shortAddress(cast.caster)}</span>
                {now !== null && <span className={styles.when}>{ago(cast.castAt, now)}</span>}
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
