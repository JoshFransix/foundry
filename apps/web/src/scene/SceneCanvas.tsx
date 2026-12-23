'use client'

import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useRouter } from 'next/navigation'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { AgXToneMapping, PCFShadowMap } from 'three'
import { desktopAssets, mobileAssets } from '@/loading/manifest'
import { loadAssets } from '@/loading/load'
import { startDirector } from '@/cast/director'
import { useExperience } from '@/state/experience'
import { profileFor } from '@/tier/tier'
import { Atmosphere } from './Atmosphere'
import { CameraRig } from './CameraRig'
import { Post } from './Post'
import { Scene } from './Scene'
import styles from './scene.module.css'
import { useCanvasActive } from './useCanvasActive'

const StudioTools =
  process.env.NODE_ENV === 'production' ? null : lazy(() => import('./StudioTools'))

interface SceneCanvasProps {
  studio: boolean
}

export default function SceneCanvas({ studio }: SceneCanvasProps) {
  const wrapper = useRef<HTMLDivElement>(null)
  const active = useCanvasActive(wrapper)
  const tier = useExperience((s) => s.tier) ?? 'lite'
  const coarse = useExperience((s) => s.coarsePointer)
  const profile = profileFor(tier, coarse)
  const router = useRouter()

  useEffect(() => startDirector(), [])

  useEffect(() => {
    const { setLoaded, setReady } = useExperience.getState()
    let cancelled = false
    loadAssets(coarse ? mobileAssets : desktopAssets, setLoaded)
      .then(() => !cancelled && setReady())
      .catch((error: unknown) => console.error(error))
    return () => {
      cancelled = true
    }
  }, [coarse])

  return (
    <div ref={wrapper} className={styles.layer} aria-hidden="true">
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={profile.dpr}
        shadows={profile.shadows ? { type: PCFShadowMap } : false}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        camera={{ fov: 40, near: 0.1, far: 60, position: [2, 1.7, 9] }}
        onCreated={({ gl }) => {
          gl.toneMapping = AgXToneMapping
          gl.toneMappingExposure = 1.15
          // Nothing that casts a shadow moves during the walk, so the shadow map is drawn on demand.
          gl.shadowMap.autoUpdate = false
        }}
      >
        <PerformanceMonitor
          ms={250}
          iterations={8}
          flipflops={1}
          bounds={() => [50, Infinity]}
          onDecline={() => {
            const { tier, tierPinned, setTier } = useExperience.getState()
            if (tier === 'full' && !tierPinned) setTier('lite')
          }}
        />
        <Atmosphere />
        <Suspense fallback={null}>
          <Scene profile={profile} onOpenCast={(id) => router.push(`/casts/${id}`)} />
        </Suspense>
        <CameraRig followScroll={!studio} />
        <Post samples={profile.samples} shimmer={profile.shimmer} />
        {StudioTools && studio && (
          <Suspense fallback={null}>
            <StudioTools />
          </Suspense>
        )}
      </Canvas>
    </div>
  )
}
