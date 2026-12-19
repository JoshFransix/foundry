import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { PointLight } from 'three'
import { walkFurnace } from '@/theatre/walk'
import { FURNACE } from './layout'
import { useMaterials } from './materials'

interface FurnaceProps {
  shadows: boolean
  shadowMapSize: number
}

export function Furnace({ shadows, shadowMapSize }: FurnaceProps) {
  const m = useMaterials()
  const light = useRef<PointLight>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const { intensity, flicker } = walkFurnace.value
    // Three detuned sines read as fire without a noise texture.
    const wobble =
      Math.sin(t * 7.3) * 0.5 + Math.sin(t * 13.1 + 1.7) * 0.3 + Math.sin(t * 2.3) * 0.2
    const k = 1 + wobble * flicker * 0.5
    if (light.current) light.current.intensity = intensity * k
    m.furnace.emissiveIntensity = 4 + 2 * k
  })

  return (
    <group name="Furnace" position={[FURNACE.x, 0, FURNACE.z]}>
      <mesh name="Furnace_Housing" position-y={1.5} castShadow receiveShadow material={m.brick}>
        <boxGeometry args={[3, 3, 2.6]} />
      </mesh>
      <mesh name="Furnace_Mouth" position={[0, FURNACE.mouthY, 1.31]} material={m.furnace}>
        <planeGeometry args={[1.1, 0.85]} />
      </mesh>
      <pointLight
        ref={light}
        name="Furnace_Light"
        position={[0, FURNACE.mouthY + 0.05, 1.7]}
        color="#ff7b2e"
        decay={2}
        castShadow={shadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0006}
        shadow-camera-near={0.2}
        shadow-camera-far={24}
      />
    </group>
  )
}
