import { PRESS } from './layout'
import { useMaterials } from './materials'

export function Press() {
  const m = useMaterials()
  return (
    <group name="Press" position={[...PRESS]}>
      <mesh name="Press_Base" position-y={0.4} castShadow receiveShadow material={m.iron}>
        <boxGeometry args={[1.5, 0.8, 0.8]} />
      </mesh>
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} name="Press_Post" position={[x, 1.6, 0]} castShadow material={m.iron}>
          <boxGeometry args={[0.18, 1.6, 0.18]} />
        </mesh>
      ))}
      <mesh name="Press_Beam" position-y={2.45} castShadow material={m.iron}>
        <boxGeometry args={[1.5, 0.25, 0.4]} />
      </mesh>
      <mesh name="Press_Die" position-y={0.85} receiveShadow material={m.iron}>
        <boxGeometry args={[0.5, 0.1, 0.5]} />
      </mesh>
      <mesh name="Press_Ram" position-y={1.95} castShadow material={m.iron}>
        <boxGeometry args={[0.4, 0.6, 0.4]} />
      </mesh>
    </group>
  )
}
