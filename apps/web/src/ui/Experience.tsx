'use client'

import dynamic from 'next/dynamic'
import { useEffect } from 'react'
import { useExperience } from '@/state/experience'
import { chooseTier, readSignals, type Tier } from '@/tier/tier'
import styles from '@/scene/scene.module.css'

const SceneCanvas = dynamic(() => import('@/scene/SceneCanvas'), { ssr: false })

const TIERS: readonly Tier[] = ['full', 'lite', 'still']

export function Experience() {
  const tier = useExperience((s) => s.tier)
  const studio = useExperience((s) => s.studio)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const signals = readSignals()
    const forced = params.get('tier') as Tier | null
    const { setTier, setReady, setStudio } = useExperience.getState()
    const chosen = forced && TIERS.includes(forced) ? forced : chooseTier(signals)
    setTier(chosen, signals.coarsePointer)
    if (chosen === 'still') setReady()

    if (process.env.NODE_ENV !== 'production' && params.has('studio')) {
      // Studio has to be up before the project is created, so the scene waits for it.
      void import('@/theatre/studio').then(({ startStudio }) => {
        startStudio()
        setStudio(true)
      })
    } else {
      setStudio(false)
    }
  }, [])

  if (tier === null || studio === null) return null
  if (tier === 'still') return <div className={styles.still} aria-hidden="true" />
  return <SceneCanvas studio={studio} />
}
