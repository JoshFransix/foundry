'use client'

import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useEffect } from 'react'
import { useExperience } from '@/state/experience'

export function SmoothScroll() {
  useEffect(() => {
    const { setScroll } = useExperience.getState()
    const progress = () => {
      const max = document.documentElement.scrollHeight - innerHeight
      return max > 0 ? Math.min(Math.max(scrollY / max, 0), 1) : 0
    }

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const onScroll = () => setScroll(progress())
      onScroll()
      addEventListener('scroll', onScroll, { passive: true })
      return () => removeEventListener('scroll', onScroll)
    }

    const lenis = new Lenis({ autoRaf: true, lerp: 0.09, wheelMultiplier: 0.9 })
    lenis.on('scroll', () => setScroll(lenis.progress))
    setScroll(progress())
    return () => lenis.destroy()
  }, [])

  return null
}
