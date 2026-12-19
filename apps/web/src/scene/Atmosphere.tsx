import { useFrame, useThree } from '@react-three/fiber'
import { FogExp2 } from 'three'
import { walkFog } from '@/theatre/walk'

export const SOOT = '#070605'

export function Atmosphere() {
  const scene = useThree((s) => s.scene)
  useFrame(() => {
    if (scene.fog instanceof FogExp2) scene.fog.density = walkFog.value.density
  })
  return (
    <>
      <color attach="background" args={[SOOT]} />
      <fogExp2 attach="fog" args={[SOOT, walkFog.value.density]} />
    </>
  )
}
