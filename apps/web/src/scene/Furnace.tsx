import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { PointLight } from 'three'
import { walkFurnace } from '@/theatre/walk'
import { around, type Point, Studs } from './details'
import { FURNACE, ROOM } from './layout'
import { useMaterials } from './materials'

interface FurnaceProps {
  shadows: boolean
  shadowMapSize: number
}

const PLINTH = 0.45
const DRUM = 2.5
const HOOD = 0.7
const BANDS = [0.85, 1.9, 2.75]
const MOUTH = { width: 0.95, height: 0.8 }

export function Furnace({ shadows, shadowMapSize }: FurnaceProps) {
  const m = useMaterials()
  const light = useRef<PointLight>(null)
  const r = FURNACE.radius
  const drumTop = PLINTH + DRUM
  const flueBase = drumTop + HOOD
  const flueLength = ROOM.roof + 1 - flueBase
  const mouthZ = r + 0.06
  const rivets = useMemo(() => BANDS.flatMap((y) => around(r * 1.03 + 0.04, y, 36)), [r])
  const frameBolts = useMemo<Point[]>(() => {
    const x = MOUTH.width / 2 + 0.07
    const y = MOUTH.height / 2 + 0.07
    return [
      [-x, -y, 0.095],
      [x, -y, 0.095],
      [-x, y, 0.095],
      [x, y, 0.095],
      [-x, 0, 0.095],
      [x, 0, 0.095],
      [0, y, 0.095],
    ]
  }, [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const { intensity, flicker } = walkFurnace.value
    // Three detuned sines read as fire without a noise texture.
    const wobble =
      Math.sin(t * 7.3) * 0.5 + Math.sin(t * 13.1 + 1.7) * 0.3 + Math.sin(t * 2.3) * 0.2
    const k = 1 + wobble * flicker * 0.5
    if (light.current) light.current.intensity = intensity * k
    m.furnace.uniforms.uGain.value = 3 * (0.85 + 0.25 * k)
  })

  return (
    <group name="Furnace" position={[FURNACE.x, 0, FURNACE.z]}>
      <group name="Furnace_Housing">
        <RoundedBox
          args={[r * 2 + 0.6, PLINTH, r * 2 + 0.6]}
          radius={0.04}
          smoothness={2}
          position-y={PLINTH / 2}
          castShadow
          receiveShadow
          material={m.brick}
        />
        <mesh position-y={PLINTH + DRUM / 2} castShadow receiveShadow material={m.brick}>
          <cylinderGeometry args={[r, r * 1.04, DRUM, 40]} />
        </mesh>
        {BANDS.map((y) => (
          <mesh key={y} position-y={y} rotation-x={Math.PI / 2} castShadow material={m.iron}>
            <torusGeometry args={[r * 1.03, 0.045, 8, 48]} />
          </mesh>
        ))}
        <Studs points={rivets} material={m.iron} size={0.02} facing="radial" />
        <mesh position-y={drumTop} rotation-x={Math.PI / 2} castShadow material={m.iron}>
          <torusGeometry args={[r * 1.06, 0.035, 8, 48]} />
        </mesh>
        <mesh position-y={drumTop + HOOD / 2} castShadow material={m.iron}>
          <cylinderGeometry args={[0.42, r * 1.06, HOOD, 40]} />
        </mesh>
        <mesh position-y={flueBase + flueLength / 2} castShadow material={m.iron}>
          <cylinderGeometry args={[0.36, 0.38, flueLength, 24]} />
        </mesh>
        {[0.7, 2.1].map((y) => (
          <mesh key={y} position-y={flueBase + y} rotation-x={Math.PI / 2} material={m.iron}>
            <torusGeometry args={[0.385, 0.028, 6, 32]} />
          </mesh>
        ))}
      </group>

      <group position={[0, FURNACE.mouthY, mouthZ]}>
        <mesh name="Furnace_Mouth" material={m.furnace}>
          <planeGeometry args={[MOUTH.width, MOUTH.height]} />
        </mesh>
        {[-1, 1].map((side) => (
          <RoundedBox
            key={`v${side}`}
            args={[0.14, MOUTH.height + 0.28, 0.12]}
            radius={0.02}
            smoothness={2}
            position={[side * (MOUTH.width / 2 + 0.07), 0, 0.03]}
            material={m.iron}
          />
        ))}
        {[-1, 1].map((side) => (
          <RoundedBox
            key={`h${side}`}
            args={[MOUTH.width + 0.28, 0.14, 0.12]}
            radius={0.02}
            smoothness={2}
            position={[0, side * (MOUTH.height / 2 + 0.07), 0.03]}
            material={m.iron}
          />
        ))}
        <Studs points={frameBolts} material={m.iron} kind="bolt" size={0.022} facing="z" />
        <RoundedBox
          name="Furnace_Sill"
          args={[MOUTH.width + 0.5, 0.06, 0.45]}
          radius={0.015}
          smoothness={2}
          position={[0, -MOUTH.height / 2 - 0.2, 0.2]}
          material={m.iron}
        />
        {[-1, 1].map((side) => (
          <mesh
            key={`b${side}`}
            name="Furnace_Sill_Bracket"
            position={[side * (MOUTH.width / 2 + 0.1), -MOUTH.height / 2 - 0.3, 0.12]}
            rotation-x={Math.PI / 4}
            material={m.iron}
          >
            <boxGeometry args={[0.04, 0.2, 0.04]} />
          </mesh>
        ))}
      </group>

      <pointLight
        ref={light}
        name="Furnace_Light"
        position={[0, FURNACE.mouthY, mouthZ + 0.7]}
        color="#ff7b2e"
        decay={1.5}
        castShadow={shadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0006}
        shadow-camera-near={0.2}
        shadow-camera-far={24}
      />
    </group>
  )
}
