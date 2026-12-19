import { CRUCIBLE } from './layout'
import { useMaterials } from './materials'

export function Crucible() {
  const m = useMaterials()
  const [x, y, z] = CRUCIBLE
  return (
    <group name="Crucible_Rig" position={[x, 0, z]}>
      {[-0.35, 0.35].map((dx) => (
        <mesh key={dx} name="Crucible_Stand" position={[dx, y / 2, 0]} castShadow material={m.iron}>
          <boxGeometry args={[0.06, y, 0.06]} />
        </mesh>
      ))}
      <group name="Crucible_Pivot" position-y={y}>
        <mesh name="Crucible" castShadow receiveShadow material={m.iron}>
          <cylinderGeometry args={[0.3, 0.24, 0.5, 28, 1, true]} />
        </mesh>
        <mesh name="Crucible_Base" position-y={-0.25} rotation-x={Math.PI / 2} material={m.iron}>
          <circleGeometry args={[0.24, 28]} />
        </mesh>
        <object3D name="Crucible_Lip" position={[0.3, 0.25, 0]} />
      </group>
    </group>
  )
}
