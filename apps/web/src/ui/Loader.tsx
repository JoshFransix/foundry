'use client'

import { useExperience } from '@/state/experience'
import styles from './loader.module.css'

export function Loader() {
  const loaded = useExperience((s) => s.loaded)
  const ready = useExperience((s) => s.ready)
  const percent = Math.round(loaded * 100)

  return (
    <div className={styles.loader} data-done={ready || undefined} aria-hidden={ready || undefined}>
      <div
        className={styles.bar}
        role="progressbar"
        aria-label="Loading the foundry"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <span style={{ transform: `scaleX(${loaded})` }} />
      </div>
      <p className={styles.label}>
        <span>Lighting the furnace</span>
        <span className={styles.percent}>{percent}%</span>
      </p>
    </div>
  )
}
