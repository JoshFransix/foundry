import { BENCH } from './layout'
import { useMaterials } from './materials'

const LEGS = [
  [-0.7, -0.4],
  [0.7, -0.4],
  [-0.7, 0.4],
  [0.7, 0.4],
] as const

export function Bench() {
  const m = useMaterials()
  return (
    <group name="Casting_Bench" position={[...BENCH]}>
      <mesh name="Casting_Bench_Top" position-y={0.84} castShadow receiveShadow material={m.iron}>
        <boxGeometry args={[1.6, 0.08, 1]} />
      </mesh>
      {LEGS.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.4, z]} castShadow material={m.iron}>
          <boxGeometry args={[0.07, 0.8, 0.07]} />
        </mesh>
      ))}
      <object3D name="Casting_Bench_Slot" position-y={0.88} />
    </group>
  )
}
