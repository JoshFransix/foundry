import { Vector2 } from 'three'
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
const SPOKES = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI) / 3)

export function Crucible() {
  const m = useMaterials()
  const { axleY } = CRUCIBLE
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
        </group>
      ))}

      <group name="Crucible_Wheel" position={[0, axleY, SPAN + 0.14]}>
        <mesh castShadow material={m.iron}>
          <torusGeometry args={[0.2, 0.018, 8, 32]} />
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

      <group name="Crucible_Pivot" position-y={axleY}>
        <mesh rotation-x={Math.PI / 2} castShadow material={m.iron}>
          <cylinderGeometry args={[0.035, 0.035, SPAN * 2 + 0.28, 12]} />
        </mesh>
        <mesh name="Crucible" castShadow receiveShadow material={m.iron}>
          <latheGeometry args={[POT_PROFILE, 40]} />
        </mesh>
        <mesh name="Crucible_Melt" position-y={0.17} rotation-x={-Math.PI / 2} material={m.molten}>
          <circleGeometry args={[0.285, 32]} />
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
        <object3D name="Crucible_Lip" position={[0.38, 0.25, 0]} />
      </group>
    </group>
  )
}
