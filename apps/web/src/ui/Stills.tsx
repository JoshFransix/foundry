'use client'

import { useExperience } from '@/state/experience'
import styles from './stills.module.css'

const FRAMES = ['floor', 'heat', 'moulds', 'pour', 'shelf'] as const

export function Stills() {
  const current = useExperience((s) => Math.round(s.scroll * (FRAMES.length - 1)))

  return (
    <div className={styles.stills} aria-hidden="true">
      {FRAMES.map((name, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={name}
          src={`/stills/${name}.webp`}
          alt=""
          decoding="async"
          fetchPriority={i === 0 ? 'high' : 'low'}
          className={styles.frame}
          data-current={i === current || undefined}
        />
      ))}
    </div>
  )
}
