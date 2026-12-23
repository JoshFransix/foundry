import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { rig, syncRig } from '@/cast/rig'
import type { TierProfile } from '@/tier/tier'
import { Bench } from './Bench'
import { Bounce } from './Bounce'
import { Crucible } from './Crucible'
import { Furnace } from './Furnace'
import { MaterialsProvider } from './materials'
import { MouldRack } from './MouldRack'
import { Piece } from './Piece'
import { Press } from './Press'
import { Room } from './Room'
import { Shelf } from './Shelf'
import { ShelfCoins } from './ShelfCoins'
import { Sparks } from './Sparks'
import { Stream } from './Stream'

const SHADOW_TAIL = 0.5

interface SceneProps {
  profile: TierProfile
  onOpenCast?: (tokenId: bigint) => void
}

export function Scene({ profile, onOpenCast }: SceneProps) {
  const gl = useThree((s) => s.gl)
  const lastDirected = useRef(-Infinity)

  // Shadows are drawn on demand, so redraw once everything has mounted.
  useEffect(() => {
    gl.shadowMap.needsUpdate = true
  }, [gl, profile.shadows, profile.shadowMapSize])

  // Runs before everything else each frame so all props read the same rig. While a cast plays,
  // things that cast shadows move, so the shadow map follows them until shortly after it ends.
  useFrame(({ clock }) => {
    syncRig()
    if (rig.directing) lastDirected.current = clock.elapsedTime
    if (clock.elapsedTime - lastDirected.current < SHADOW_TAIL) gl.shadowMap.needsUpdate = true
  }, -1)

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
      <ShelfCoins onOpen={onOpenCast} />
      <Stream />
      <Sparks count={profile.sparks} />
      <Piece />
    </MaterialsProvider>
  )
}
