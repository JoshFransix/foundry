import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import type { TierProfile } from '@/tier/tier'
import { Bench } from './Bench'
import { Bounce } from './Bounce'
import { Crucible } from './Crucible'
import { Furnace } from './Furnace'
import { MaterialsProvider } from './materials'
import { MouldRack } from './MouldRack'
import { Press } from './Press'
import { Room } from './Room'
import { Shelf } from './Shelf'

export function Scene({ profile }: { profile: TierProfile }) {
  const gl = useThree((s) => s.gl)

  // Shadows are drawn on demand, so redraw once everything has mounted.
  useEffect(() => {
    gl.shadowMap.needsUpdate = true
  }, [gl, profile.shadows, profile.shadowMapSize])

  return (
    <MaterialsProvider>
      <Bounce />
      <Room />
      <Furnace shadows={profile.shadows} shadowMapSize={profile.shadowMapSize} />
      <Crucible />
      <Bench />
      <MouldRack />
      <Press />
      <Shelf />
    </MaterialsProvider>
  )
}
