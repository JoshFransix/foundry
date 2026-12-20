'use client'

import { useEffect } from 'react'
import { readSoundPreference, useSound } from '@/sound/sound'
import styles from './header.module.css'

export function SoundToggle() {
  const on = useSound((s) => s.on)
  const setOn = useSound((s) => s.setOn)

  // Browsers only allow audio after a gesture, so a saved preference waits for the first one.
  useEffect(() => {
    if (!readSoundPreference()) return
    const resume = () => useSound.getState().setOn(true)
    addEventListener('pointerdown', resume, { once: true })
    addEventListener('keydown', resume, { once: true })
    return () => {
      removeEventListener('pointerdown', resume)
      removeEventListener('keydown', resume)
    }
  }, [])

  return (
    <button
      type="button"
      className={styles.toggle}
      aria-pressed={on}
      aria-label={on ? 'Turn sound off' : 'Turn sound on'}
      title={on ? 'Sound on' : 'Sound off'}
      onClick={() => setOn(!on)}
    >
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
        <path d="M3 8h3l4-3v10l-4-3H3z" fill="currentColor" />
        {on ? (
          <path
            d="M13 7.5a3.5 3.5 0 0 1 0 5M15 5.5a6.5 6.5 0 0 1 0 9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="m13 8 4 4m0-4-4 4"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        )}
      </svg>
    </button>
  )
}
