import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { type Group, type Mesh, Vector2, Vector3 } from 'three'
import { rig } from '@/cast/rig'
import { CRUCIBLE } from './layout'
import { useMaterials } from './materials'

const POT_PROFILE = [
  [0, -0.32],
  [0.22, -0.32],
  [0.26, -0.26],
  [0.3, 0.12],
  [0.33, 0.22],
  [0.33, 0.25],
  [0.29, 0.25],
  [0.27, 0.12],
  [0.22, -0.24],
  [0, -0.26],
].map(([x, y]) => new Vector2(x, y))

const SPAN = 0.52
const LIP = new Vector2(0.38, 0.25)
const MELT = { top: 0.17, bottom: -0.2, radius: 0.285 }
export const MAX_TILT = 1.15

/** World position of the pouring lip at a given tilt, 0 upright to 1 fully over. */
export function lipAt(tilt: number, out = new Vector3()): Vector3 {
  const a = -tilt * MAX_TILT
  const c = Math.cos(a)
  const s = Math.sin(a)
  return out.set(
    CRUCIBLE.x + LIP.x * c - LIP.y * s,
    CRUCIBLE.axleY + LIP.x * s + LIP.y * c,
    CRUCIBLE.z,
  )
}
const SPOKES = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3)
const BAND_Y = -0.05
const bandRadius = 0.26 + ((BAND_Y + 0.26) / 0.38) * 0.04

export function Crucible() {
  const m = useMaterials()
  const pivot = useRef<Group>(null)
  const melt = useRef<Mesh>(null)
  const { axleY } = CRUCIBLE

  useFrame(() => {
    if (pivot.current) pivot.current.rotation.z = -rig.tilt * MAX_TILT
    if (melt.current) {
      const level = 1 - rig.fill * 0.9
      melt.current.position.y = MELT.bottom + (MELT.top - MELT.bottom) * level
      melt.current.scale.setScalar(0.78 + 0.22 * level)
    }
  })

  return (
    <group name="Crucible_Rig" position={[CRUCIBLE.x, 0, CRUCIBLE.z]}>
      {[-1, 1].map((side) => (
        <group key={side} position-z={side * SPAN}>
          <mesh position-y={axleY / 2} castShadow receiveShadow material={m.iron}>
            <boxGeometry args={[0.1, axleY, 0.08]} />
          </mesh>
          <mesh position-y={0.03} castShadow receiveShadow material={m.iron}>
            <boxGeometry args={[0.7, 0.06, 0.16]} />
          </mesh>
          <mesh name="Crucible_Bearing" position-y={axleY} castShadow material={m.iron}>
            <boxGeometry args={[0.16, 0.14, 0.11]} />
          </mesh>
          {[-0.22, 0.22].map((x) => (
            <mesh key={x} position={[x, 0.075, 0]} material={m.iron}>
              <cylinderGeometry args={[0.025, 0.025, 0.03, 6]} />
            </mesh>
          ))}
        </group>
      ))}

      <group name="Crucible_Wheel" position={[0, axleY, -SPAN - 0.14]}>
        <mesh castShadow material={m.iron}>
          <torusGeometry args={[0.2, 0.018, 8, 32]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} material={m.iron}>
          <cylinderGeometry args={[0.04, 0.04, 0.05, 12]} />
        </mesh>
        <mesh
          name="Crucible_Wheel_Grip"
          position={[0, 0.2, -0.07]}
          rotation-x={Math.PI / 2}
          material={m.iron}
        >
          <cylinderGeometry args={[0.016, 0.016, 0.12, 8]} />
        </mesh>
        {SPOKES.map((a) => (
          <mesh
            key={a}
            rotation-z={a}
            position={[Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0]}
            material={m.iron}
          >
            <boxGeometry args={[0.2, 0.016, 0.016]} />
          </mesh>
        ))}
      </group>

      <group ref={pivot} name="Crucible_Pivot" position-y={axleY}>
        <mesh rotation-x={Math.PI / 2} castShadow material={m.iron}>
          <cylinderGeometry args={[0.035, 0.035, SPAN * 2 + 0.28, 12]} />
        </mesh>
        <mesh name="Crucible" castShadow receiveShadow material={m.iron}>
          <latheGeometry args={[POT_PROFILE, 40]} />
        </mesh>
        <mesh position-y={BAND_Y} rotation-x={Math.PI / 2} castShadow material={m.iron}>
          <torusGeometry args={[bandRadius, 0.016, 6, 40]} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            name="Crucible_Trunnion"
            position-z={side * 0.31}
            rotation-x={Math.PI / 2}
            castShadow
            material={m.iron}
          >
            <cylinderGeometry args={[0.07, 0.08, 0.06, 16]} />
          </mesh>
        ))}
        <mesh
          ref={melt}
          name="Crucible_Melt"
          position-y={MELT.top}
          rotation-x={-Math.PI / 2}
          material={m.molten}
        >
          <circleGeometry args={[MELT.radius, 32]} />
        </mesh>
        <mesh
          name="Crucible_Spout"
          position={[0.33, 0.235, 0]}
          rotation-z={-0.35}
          castShadow
          material={m.iron}
        >
          <boxGeometry args={[0.12, 0.03, 0.12]} />
        </mesh>
        <object3D name="Crucible_Lip" position={[LIP.x, LIP.y, 0]} />
      </group>
    </group>
  )
}
